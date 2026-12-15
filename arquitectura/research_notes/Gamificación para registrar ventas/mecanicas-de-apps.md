# Catálogo de mecánicas de enganche en apps de consumo (rachas, metas, ligas, recompensas)

Notas de investigación al 10-dic-2026. Cada dato lleva su fuente y su fecha cuando la
fuente es antigua. «Dato de la empresa» = cifra publicada por la propia empresa (blog,
carta a accionistas, centro de ayuda); no es una medición independiente. Las cifras de
experimentos A/B de Duolingo son relativas (B contra A), no absolutas.

---

## 1. Duolingo: reglas de la racha, protecciones, metas, ligas, notificaciones y efectos publicados

### Takeaway
Duolingo es el único caso con muchas cifras propias: la racha se extiende con **una
lección al día** (separada de la meta diaria), se protege con «congeladores» comprados o
equipados por adelantado, se repara con gemas o con la suscripción, y se refuerza con
animaciones de hitos, rachas con amigos, ligas semanales y recordatorios elegidos por un
algoritmo bandido. Las mejoras publicadas son pequeñas por experimento (+0,38 % a +3,3 %)
pero acumuladas explican, según la empresa, un DAU 4,5 veces mayor en cuatro años.

### Cited Findings

**Regla base de la racha**
- La racha es una serie de días consecutivos con al menos una lección; un día sin práctica corta la racha; el congelador («Streak Freeze») se compra y equipa antes, y cubre el día perdido — [Duolingo blog, protecting streaks](https://blog.duolingo.com/protecting-streaks-from-site-issues/) (dato de la empresa).
- Cambio clave (≈2019, publicado 19-nov-2020): antes la racha exigía cumplir la **meta diaria** (XP); se separó y ahora **una sola lección** extiende la racha; la meta diaria se sigue por separado — [Duolingo blog, Improving the streak (Anton Yu, 19-nov-2020)](https://blog.duolingo.com/improving-the-streak/) (dato de la empresa).
- Resultado de esa separación (A/B): retención al día 14 **+3,3 %**; aprendices activos diarios **+1 %**; aprendices diarios con racha **+10,5 %** a los 20 días; en aprendices nuevos **+19 %**. Costo: menos personas llegaron a su meta diaria (sin cifra) — [Duolingo blog, Improving the streak](https://blog.duolingo.com/improving-the-streak/) (dato de la empresa).
- Quien tiene racha de 7 días tenía **2,4 veces** más probabilidad de volver al día siguiente que quien no tenía racha; los aprendices con racha de 7+ días aumentaron **más de 40 %**; un año después «poco más de la mitad» de los aprendices diarios tenía racha de 7+ días (antes, cerca de un tercio) — [Duolingo blog, Improving the streak (2020)](https://blog.duolingo.com/improving-the-streak/) (dato de la empresa).
- Antes del cambio, casi 40 % de quienes estaban activos dos días seguidos sin racha tenían la meta «intensa» (la meta alta rompía la racha) — [Duolingo blog, Improving the streak](https://blog.duolingo.com/improving-the-streak/).

**Hitos, animaciones y congeladores**
- Animación nueva de hito de racha: **+1,7 %** de probabilidad de que un aprendiz nuevo siga usando la app 7 días después — [Duolingo blog, How the streak builds habit (Osman Mansur, 31-ene-2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) (dato de la empresa).
- Permitir **dos congeladores equipados a la vez**: **+0,38 %** de aprendices activos diarios (relativo) — [Duolingo blog, How the streak builds habit (2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) (dato de la empresa).
- Quien llega a racha de 7 días es **3,6 veces** más probable de completar su curso; >6 millones de personas tenían racha de 7+ días (ene-2022); recargar congeladores costaba 400 gemas en la captura — [Duolingo blog (2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) (dato de la empresa).
- Argumento de diseño: pasar de 2 a 3 días es +50 %, de 200 a 201 es +0,5 %; por eso los hitos tempranos pesan más — [Duolingo blog (2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/).
- Reparar la racha («Streak Repair») cuesta gemas; Super incluye 1 reparación gratis al mes; el congelador debe estar equipado antes del día perdido — [Android Authority](https://androidauthority.com/duolingo-revive-broken-streak-event-3673004/) y guías de terceros; no verificado en página oficial de ayuda.
- Evento puntual de «revivir racha»: quienes perdieron una racha de 30+ días la recuperaban completando tres lecciones seguidas (reparación por esfuerzo, no por pago) — [Android Authority](https://androidauthority.com/duolingo-revive-broken-streak-event-3673004/) (fecha del evento no confirmada).
- «Deceptive.design» cataloga la reparación pagada de la racha de Duolingo como patrón engañoso — [deceptive.design](https://www.deceptive.design/articles/when-a-user-uses-duolingo-on-a-series-of-consecutive-days-this-is-called-a-streak-if-users-miss-a-day-they-can-pay-to-repair-it).

**Amuleto de fin de semana («Weekend Amulet»)**
- Objeto de la tienda que, equipado el viernes, mantenía la racha aunque no se usara la app el fin de semana. Resultado reportado: quienes lo recibían eran **4 % más propensos a volver una semana después** y **5 % menos propensos a perder la racha**. Ya no se vende (retirado hacia fines de 2021 o inicios de 2022, según guías) — [Duolingo, making.duolingo.com](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals) (cifra vista en el resumen del buscador; la página no se leyó completa); fecha de retiro: [Duolingo Wiki (fandom)](https://duolingo.fandom.com/wiki/Shop/Streak_freeze) (no oficial).

**Rachas con amigos («Friend Streak»)**
- Hasta **5 amigos**; cada uno hace su lección diaria; no hay que hacer nada juntos («como estudiar al lado de un amigo en la biblioteca»); requiere invitación aceptada y seguirse mutuamente. Quien tiene al menos una racha con amigo es **22 % más probable** de completar su lección diaria, y sube con más rachas; 57 % de usuarios tiene al menos un amigo; eligieron 5 porque más agregaba complejidad con poca ganancia — [Duolingo blog, Product lessons from Friend Streak (Jackson Shuttleworth, 20-sep-2024)](https://blog.duolingo.com/product-lessons-friend-streak/) (dato de la empresa); [Duolingo blog, Friend Streak](https://blog.duolingo.com/friend-streak/).
- Carta de Q4 2024 (feb-2025): **más de 10 millones** de usuarios con racha de un año o más, y **un tercio de los DAU** con una racha con amigo — [Duolingo, carta a accionistas Q4 FY2024 (SEC)](https://www.sec.gov/Archives/edgar/data/1562088/000156208825000039/q4fy24duolingo12-31x24shar.htm) (dato de la empresa; cifra tomada del resumen del buscador).

**Ligas (tablas semanales) y crecimiento**
- Al lanzar las ligas: tiempo de aprendizaje total **+17 %**; aprendices muy comprometidos (1+ hora al día, 5 días a la semana) **se triplicaron aprox.**; D1 y D7 mejoraron con significancia (sin cifra) — [Jorge Mazal (ex CPO), Lenny's Newsletter, 28-feb-2023](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth) (dato de la empresa vía ex ejecutivo).
- Notificación «salvarracha» («streak saver») tarde en la noche para quien está por perder la racha: «gran victoria», sin cifra. Proporción de DAU con racha de 7+ días: **casi se triplicó**, a más de la mitad del DAU — [Mazal, Lenny's Newsletter (2023)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth).
- CURR (retención de usuarios actuales) subió **21 %** en cuatro años = la pérdida diaria de los mejores usuarios bajó **más de 40 %**; en su modelo, CURR movía el DAU **5 veces** más que la segunda palanca; DAU **×4,5** en cuatro años. Experimentos que fallaron: contador de movimientos al estilo de un juego de puzzle (sin efecto) y programa de referidos (solo +3 % de nuevos usuarios) — [Mazal, Lenny's Newsletter (2023)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth).
- Modelo de crecimiento: ≈90 % del DAU está en estado «usuario actual»; en riesgo semanal los primeros 7 días sin actividad, riesgo mensual hasta 22 días más, «dormido» tras 30 días; ≈7 % del MAU paga Super — [Duolingo blog, growth model (Erin Gustafson, 17-feb-2023)](https://blog.duolingo.com/growth-model-duolingo/) (dato de la empresa).
- Regla de notificaciones: «proteger el canal»: aumentar la cantidad de notificaciones exigía justificación fuerte y aprobación del CEO — [Mazal, Lenny's Newsletter (2023)](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth).

**Algoritmo de notificaciones (Yancey y Settles, KDD 2020)**
- «A Sleeping, Recovering Bandit Algorithm for Optimizing Recurring Notifications»: algoritmo «Recovering Difference Softmax». Brazos = plantillas de recordatorio; recompensa = completar una lección (en el conjunto de datos, conversión dentro de 2 horas). «Sleeping» = no todas las plantillas son elegibles para todos (p. ej., las de apuesta de racha solo para quien la tiene); «recovering» = una plantilla vista hace poco se penaliza (efecto novedad) y su valor se «recupera» con el tiempo, espaciado con la misma curva de olvido que usan para el vocabulario — [Duolingo Research, paper KDD 2020](https://research.duolingo.com/papers/yancey.kdd20.pdf); [Duolingo blog, «Hi, it's Duo» (3-sep-2020)](https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/) (dato de la empresa).
- Datos: ≈200 millones de recordatorios en 34–35 días; publicaron el conjunto de datos para replicar. El blog no da porcentaje de mejora: dice que más aprendices completaron lecciones y que «trajo de vuelta a decenas de miles de aprendices nuevos» — [Duolingo blog (2020)](https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/); [Duolingo Research](https://research.duolingo.com/).
- El rendimiento de una plantilla cambia por idioma («Time for [idioma]» funciona en chino, no en inglés) — [Duolingo blog (2020)](https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/).

**Widget y pantalla de bloqueo**
- Widget de iOS lanzado en jul-2022: quienes lo usan tienen «mucho mejor retención», incluso controlando que son más comprometidos (sin tamaño del efecto); la mitad de quienes lo tienen instalado tiene racha de 6+ meses (correlación, no efecto) — [Duolingo blog, widget feature](https://blog.duolingo.com/duolingo-widget-feature/) (dato de la empresa).
- Widget de pantalla de bloqueo con el número de días de racha bajo la hora — [Duolingo blog, widget feature](https://blog.duolingo.com/widget-feature).
- Reporte de ene-2026: Duolingo habría usado Live Activities (pantalla de bloqueo / Dynamic Island) para mostrar anuncios, contra las guías de Apple — [Michael Tsai, 7-ene-2026](https://mjtsai.com/blog/2026/01/07/) (reporte de segunda mano; no vi respuesta de Duolingo).

**Vidas → Energía (2025)**
- En jul-2025 Duolingo reemplazó 5 vidas («hearts», que se perdían por error) por **25 de energía** que se gasta con cada ejercicio; revisar errores no gasta energía; Super y Max tienen energía ilimitada. Razón dada: el sistema de vidas castigaba los errores y desanimaba a principiantes — [Duolingo blog, Energy](https://blog.duolingo.com/duolingo-energy/); [AOL/press](https://www.aol.com/news/duolingo-bringing-energy-language-learning-120004759.html). Crítica: se percibe como cobro; hay peticiones para volver a las vidas — [Android Authority](https://www.androidauthority.com/quitting-duolingo-energy-system-3599842/); [change.org](https://www.change.org/p/duolingo-hearts-not-energy).

**Contexto de negocio (cartas a accionistas)**
- Q3 2025: 50,5 M DAU (+36 % anual) — [Duolingo carta Q3 2025](https://investors.duolingo.com/static-files/c9bf5861-b19d-4396-b060-c0dbeefd34f5). Q4 2025: 52,7 M DAU (+30 %), crecimiento desacelerado en 2025, guía de ≈20 % para 2026, y la empresa dice priorizar crecimiento de usuarios sobre monetización — [Duolingo carta Q4 2025](https://investors.duolingo.com/static-files/961ce633-3cee-49d0-bd7a-2c63731d45fb) (dato de la empresa).

### Inferences
- Lo que más movió la aguja en Duolingo fue **bajar la barra mínima** para contar el día (una lección, no la meta). Para Coddvisor el equivalente es «una venta registrada (o la caja abierta/cerrada) cuenta el día», y la meta de monto o cantidad va aparte.
- Las protecciones (congelador, amuleto) dan efectos chicos pero positivos; su valor es evitar que la persona abandone al romper una racha larga.
- Las rachas con amigos (+22 %) sugieren una variante de «racha del equipo» entre dueño y empleados, o entre sedes.
- El algoritmo bandido necesita volumen grande; con pocos usuarios conviene empezar con pocas plantillas, rotación para evitar desgaste, y un tope de envíos («proteger el canal»).

### Gaps
- No encontré cifras oficiales actuales de reglas de «Streak Society» (niveles 365 días, recompensas), de misiones («Quests») ni de reglas exactas de ascenso/descenso de ligas; la wiki fandom no es fuente confiable.
- No pude leer el PDF del paper KDD (texto comprimido); no confirmo cifras exactas de mejora en DAU o retención de nuevos usuarios del bandido.
- No hallé publicación oficial de Duolingo con el tono «pasivo-agresivo» del búho ni la regla de dejar de notificar tras X días de inactividad.
- No hallé cifra oficial del efecto del widget aislado, ni del congelador sin otros cambios.
- No confirmé el precio vigente (dic-2026) del congelador ni de la reparación.

---

## 2. Rachas sociales y de contenido: Snapchat, BeReal, Wordle/NYT Games, Headspace/Calm

### Takeaway
Snapchat creó la racha social diaria entre dos personas y luego agregó restauración (una
gratis, el resto pagado o en la suscripción); es también el caso más criticado por presión
en adolescentes. Headspace mantiene la «run streak» pero la hizo **opcional** (se puede
apagar). En NYT Games la racha depende del rompecabezas del día y no se repara.

### Cited Findings
- Snapchat (1-mar-2023): prueba para **restaurar una racha gratis** con un toque, y plan de que los suscriptores de Snapchat+ puedan congelar rachas. Texto de la empresa: perder una racha «no significa que la amistad se enfrió» — [Snap Newsroom, Keep the streak with Restore (1-mar-2023)](https://newsroom.snap.com/keep-the-streak-with-restore) (dato de la empresa).
- Restauraciones adicionales a US$0,99 en EE. UU.; el cupo de Snapchat+ es contradictorio (1 al mes según una guía, 5 según otra); ventana de 24 h según una guía — [MobileSyrup (2023)](https://mobilesyrup.com/2023/03/02/snap-rolls-out-new-way-to-let-users-keep-their-snap-streaks-going/); [Social Media Today](https://www.socialmediatoday.com/news/snapchat-will-now-enable-users-to-restore-snap-streaks/644032/); [Alphr](https://www.alphr.com/snapchat-get-streak-back/) (fuentes contradictorias).
- Regla Snapstreak: si alguien no responde en 24 h, la racha se rompe; la racha funciona como «puntaje social» — [Business Insider vía resumen (2016)](https://www.huffpost.com/entry/how-grown-ups-can-help-girls-stressed-out-by-snapstreaks_b_5910a343e4b046ea176aedb3).
- Estudio van Essen et al. (2023, Telematics and Informatics Reports): relación entre rachas de Snapchat y uso problemático del teléfono en adolescentes, con efecto pequeño — [resumen en blog UBC](https://blogs.ubc.ca/etec523/?p=11212) (doi 10.1016/j.teler.2023.100087; no leí el original).
- Bits of Freedom (mar-2026): adolescentes sienten presión de otros para extender la racha, miedo a decepcionar, y algunos pasan más tiempo del que quieren — [EDRi](https://edri.org/our-work/new-study-reveals-how-young-people-are-influenced-by-gamification-features-on-snapchat/).
- Headspace: la «Run Streak» se puede **apagar** desde el perfil; se reinicia a 0 si pasan más de 24 h desde la última sesión — [Headspace Help, run streak](https://help.headspace.com/hc/en-us/articles/215730567-How-does-the-run-streak-feature-work); [Headspace Help, Updated Profile](https://help.headspace.com/hc/en-us/articles/6096184071323-Updated-Profile) (dato de la empresa).
- Otra app de meditación (Ten Percent Happier) muestra «Mindful Days» (días totales) y una racha que se puede ver diaria o **semanal** — [Ten Percent support](https://support.tenpercent.com/article/114-mindful-days-statistics-in-your-app-profile).
- NYT Connections: la racha exige resolver el rompecabezas del día antes de medianoche local; jugar archivos o repetir no recupera el día; según un FAQ de tercero, la ayuda de NYT dice que una racha rota no se repone — [positioniseverything (no oficial)](https://www.positioniseverything.net/nyt-connections-reset-time-streak-rules-colors-archive-and-sharing-explained/). Al migrar Wordle a NYT (2022) se rompieron rachas y NYT dijo trabajar en restaurarlas — [GamesRadar](https://gamesradar.com/well-damn-it-looks-like-wordle-streaks-did-reset-after-the-new-york-times-transfer). Wordle agregó insignias de logros — [Digital Trends](https://www.digitaltrends.com/gaming/you-can-now-flex-your-logophile-skills-with-achivement-badges-in-wordle/?rand=7105).

### Inferences
- Patrón «contar días en vez de días seguidos» (Mindful Days, «días con ventas este mes») evita el castigo por un día perdido y encaja con negocios que cierran domingos o feriados.
- La racha de dos personas (Snap) es la más pegajosa y la más criticada; en un negocio, una racha «del equipo» no debería exponer a un empleado ante sus compañeros.
- Las rachas rotas por fallas del sistema (Wordle, Duolingo) deben repararse automáticamente: en Coddvisor, una venta registrada sin red que sube después debe contar el día en que ocurrió.

### Gaps
- No encontré fuente sobre BeReal (aviso diario a hora aleatoria, ventana de 2 minutos, publicaciones tardías) ni cifras de su efecto; queda pendiente.
- No encontré anuncio oficial de NYT de un «streak freeze» o «streak restore» para Wordle o Connections; no puedo confirmar que exista a dic-2026.
- No hallé fuente sobre si Headspace o Calm reemplazaron la racha por «mindful days»; solo que Headspace la hizo opcional.
- No encontré cifras publicadas por Snap sobre el efecto de la restauración.

---

## 3. Fitness: anillos de Apple Watch, Strava, Fitbit, Nike Run Club, Pokémon GO

### Takeaway
Apple cerró la crítica de «los anillos no perdonan» en watchOS 11 (2024) con **pausar
anillos** sin perder la racha y **metas distintas por día de la semana**. Strava usa
**rachas semanales** (una actividad de 60 s por semana). Pokémon GO premia el 7.º día
seguido de una acción sencilla.

### Cited Findings
- watchOS 11 (anunciado jun-2024): pausar los anillos por hoy, hasta fin de semana, hasta fin de mes o personalizado (máximo 90 días según reportes de beta), **sin afectar las rachas de premios** — [9to5Mac (16-jul-2024)](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/); [iMore](https://www.imore.com/health-fitness/apple-watch/how-to-pause-activity-streaks-in-watchos-11); [heise](https://heise.de/-9955575).
- watchOS 11: metas de Moverse, Ejercicio y Pararse **distintas por día de la semana** (p. ej., meta más baja el fin de semana) — [MacRumors (18-jun-2024)](https://www.macrumors.com/2024/06/18/watchos-11-custom-activity-goals-different-days); [MacRumors, preview watchOS 11](https://www.macrumors.com/2024/06/10/apple-previews-watchos-11-with-new-health-and-workout-features/).
- Strava «Streaks»: semanas de lunes a domingo; basta **una actividad de 60 segundos o más** de cualquier tipo, incluso carga manual; gratis y de pago; borrar la única actividad de la semana rompe la racha y restaurarla la devuelve; subir después una actividad grabada repone la semana; avisos en semanas 2–5 y en hitos (10, 15, 25, 1, 2, 3 años) que **no se pueden apagar** — [Strava Support, Streaks on Strava](https://support.strava.com/hc/en-us/articles/36553427481997-Streaks-on-Strava) (dato de la empresa; sin fecha de lanzamiento).
- Crítica: el resumen semanal de Strava hace sentir mal a algunos usuarios — [road.cc](https://road.cc/content/tech-news/stravas-weekly-snapshot-makes-me-feel-bad-307315).
- Zwift «Week Streaks» desde mar-2024 (build 1.54) — [Zwift Insider](https://zwiftinsider.com/week-streaks).
- Pokémon GO: bono por la primera captura y la primera PokéStop de cada día; al 7.º día seguido, bono grande; se reinicia a medianoche local. Monto contradictorio: 2.000 XP y 2.400 polvo estelar (página oficial) frente a 2.500 XP y 3.000 polvo (centro de ayuda) — [Pokémon GO, Daily bonus](https://pokemongo.com/news/daily-bonus); [Niantic Help](https://niantic.helpshift.com/hc/en/6-pokemon-go/faq/105-daily-bonuses/) (fuentes oficiales contradictorias). Hay eventos que multiplican el bono de racha — [Leek Duck (ago-2023)](https://leekduck.com/events/august-2023-streak-bonus/).

### Inferences
- «Pausar» + «metas por día» es el modelo más fácil de trasladar a una bodega: el negocio marca días cerrados (domingo, feriado) y la racha no se rompe; la meta de ventas puede ser distinta de lunes a sábado.
- Racha semanal (Strava) es la variante más indulgente y sirve para el dueño que revisa reportes; la diaria sirve para el registro de ventas.

### Gaps
- No encontré cifras publicadas por Apple sobre el efecto de los anillos, los desafíos mensuales o la pausa.
- No investigué con fuente Fitbit (insignias), Nike Run Club (niveles por color/kilómetros), ni «kudos»/desafíos de Strava con cifras; quedan pendientes.
- No encontré fecha oficial de lanzamiento de las rachas semanales de Strava.

---

## 4. Finanzas y productividad: YNAB, Monzo/Revolut, Todoist Karma, GitHub, Habitica, Forest, Local Guides, Microsoft Rewards

### Takeaway
Las apps de productividad separan **puntos acumulados (karma, niveles)** de **rachas**, y
casi todas dan una salida: Todoist tiene modo vacaciones y días libres; Microsoft Rewards
regala días de protección y permite restaurar; Habitica permite pausar el daño. Monzo
convirtió un reto de ahorro diario en una función automática con más de un millón de
participantes.

### Cited Findings
- Todoist Karma: metas por defecto de **5 tareas diarias y 25 semanales**, configurables; meta 0 apaga la diaria; **días libres** (p. ej., sábado y domingo no cuentan); **modo vacaciones** pausa el karma sin presión; bajar la meta a mitad del día no salva la racha si no se completa otra tarea; soporte puede restaurar la racha más reciente solo en planes Pro/Business, **hasta 3 veces por cuenta**; karma inicial 50 puntos — [Todoist Help, Karma](https://todoist.com/help/articles/introduction-to-karma-OgWkWy); [Todoist Help, Vacation mode](https://todoist.com/help/articles/turn-on-or-off-vacation-mode-in-todoist-pAQmRp); [Todoist Help, Productivity view](https://todoist.com/help/articles/360000410829) (dato de la empresa).
- Microsoft Rewards: racha de «daily set»; se empieza con **14 días de protección**; si se pierde una tarea con la protección activa, se gasta un día de protección; la racha usa el huso horario del dispositivo (VPN o cambio de huso la puede romper); se agregó restauración de racha — [Microsoft Support, Streak protection](https://support.microsoft.com/en-us/accounts-billing/rewards/microsoft-rewards-streak-protection) (dato de la empresa); [Windows Central](https://www.windowscentral.com/software-apps/microsoft-rewards-expands-to-all-7-continents-with-new-streak-restore-and-protection-capabilities-oh-you-can-learn-a-new-language-for-free-for-using-bing-on-edge-too). Bonos de 45 puntos a los 3 días y 150 cada 10 días: solo respuestas de la comunidad — [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/5821956/microsoft-streak) (no oficial).
- Google Maps Local Guides: 10 niveles por puntos (nivel 2 = 15, 3 = 75, 4 = 250, 5 = 500, 6 = 1.500, 7 = 5.000, 8 = 15.000, 9 = 50.000, 10 = 100.000); reseña 10 puntos, foto 5, calificación 1; los puntos no vencen pero bajan si se elimina contenido por política — [Google Maps Help, Local Guides points, levels & badging](https://support.google.com/maps/answer/6225851?hl=en) (dato de la empresa).
- Monzo 1p Saving Challenge: 365 días, cada día se ahorra 1 penique más (total £667,95); desde 2025 es **automático**; Monzo dijo que más de **1 millón** participaba y se ahorraron más de 111 millones de peniques en enero de 2025; la versión 2026 paga interés y sorteos, solo para planes pagados — [Monzo, 1p saving challenge](https://monzo.com/features/1p-saving-challenge); [Monzo blog, building the 1p challenge](https://monzo.com/blog/building-the-1p-saving-challenge); [Monzo Help (2025)](https://monzo.com/help/1p-savings-challenge/1p-savings-challenge-subs) (dato de la empresa; cifra de participantes vía resumen de prensa [inkl](https://www.inkl.com/news/monzo-launches-first-automated-1p-savings-challenge-for-2025)).
- Crítica: los retos y redondeos pagan poco interés («trampa de la gamificación») — [Atom bank](https://www.atombank.co.uk/newsroom/gamification-trap/); [Which?](https://www.which.co.uk/news/article/is-the-monzo-1p-savings-challenge-worth-trying-a03io4q8p3Ha).
- Habitica: las tareas diarias no cumplidas quitan vida al avatar; a vida 0 pierde un nivel, el oro y una pieza de equipo; opción «Pause Damage» (descansar en la posada) — [goalsandprogress (guía)](https://goalsandprogress.com/habitica-alternatives/) (no oficial).
- Forest: un árbol crece durante el tiempo de concentración y **muere** si se abre otra app; castigo solo virtual — [lilachbullock (guía)](https://www.lilachbullock.com/habitica-alternatives/) (no oficial).

### Inferences
- Para Coddvisor, el patrón Todoist (meta diaria + semanal, días libres, modo vacaciones) y el patrón Microsoft (banco de días de protección por adelantado) son las formas más limpias de perdón sin cobrar.
- Local Guides muestra niveles por puntos acumulados que no vencen: sirve para premiar el uso de largo plazo sin la ansiedad de la racha.
- El caso Monzo enseña que un reto con fecha y meta clara (365 días) se puede automatizar; en ventas, un «reto del mes» (registrar todas las ventas de diciembre) es análogo.

### Gaps
- No encontré fuente sobre «Age of Money» de YNAB ni sobre sus metas; pendiente (no lo describo de memoria).
- No encontré datos de Revolut (retos de ahorro, redondeos) ni resultados medidos.
- No hallé cifras de efecto de Habitica, Forest, Local Guides o Todoist Karma.

---

## 5. Mecánicas con días libres o perdón

### Takeaway
Hay al menos siete formas de perdón documentadas: protección comprada antes (congelador),
banco de días regalados (Microsoft), pausa explícita (Apple, Todoist, Habitica), días
libres fijos (Todoist, metas por día de Apple), período semanal en vez de diario (Strava),
reparación después (pagada en Snap y Duolingo, por esfuerzo en el evento de Duolingo, por
soporte en Todoist) y reparación automática por falla del sistema (Duolingo).

### Cited Findings
- Protección comprada y equipada antes del día perdido; hasta 2 a la vez (+0,38 % DAU) — [Duolingo blog (2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/).
- Protección de fin de semana (amuleto): +4 % vuelve a la semana, −5 % pierde la racha; retirada — [making.duolingo.com](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals).
- Banco de 14 días de protección que se gastan solos — [Microsoft Support](https://support.microsoft.com/en-us/accounts-billing/rewards/microsoft-rewards-streak-protection).
- Pausa por día, semana, mes o personalizada sin perder la racha — [9to5Mac (2024)](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/).
- Modo vacaciones y días libres fijos — [Todoist Help](https://todoist.com/help/articles/turn-on-or-off-vacation-mode-in-todoist-pAQmRp).
- Racha semanal con mínimo de 60 s y posibilidad de subir actividades tarde — [Strava Support](https://support.strava.com/hc/en-us/articles/36553427481997-Streaks-on-Strava).
- Reparación pagada (US$0,99 extra en Snap; gemas en Duolingo) — [MobileSyrup](https://mobilesyrup.com/2023/03/02/snap-rolls-out-new-way-to-let-users-keep-their-snap-streaks-going/); [Android Authority](https://androidauthority.com/duolingo-revive-broken-streak-event-3673004/).
- Reparación por esfuerzo (tres lecciones seguidas para revivir rachas de 30+ días) — [Android Authority](https://androidauthority.com/duolingo-revive-broken-streak-event-3673004/).
- Reparación por soporte, máximo 3 veces, solo planes pagos — [Todoist Help](https://todoist.com/help/articles/introduction-to-karma-OgWkWy).
- Protección automática ante fallas del sitio — [Duolingo blog, protecting streaks](https://blog.duolingo.com/protecting-streaks-from-site-issues/).
- Racha opcional que se puede apagar — [Headspace Help](https://help.headspace.com/hc/en-us/articles/6096184071323-Updated-Profile).

### Inferences
- Ventana móvil «X de los últimos 7 días» no la encontré documentada como mecánica oficial de ninguna de estas apps; es una variante válida de diseño, pero sin evidencia publicada.
- Para un negocio con horario fijo, lo más natural es que el negocio declare sus días de atención (dato configurable) y la racha cuente solo esos días; feriados y vacaciones como pausa.
- La reparación pagada es la que más crítica atrae (deceptive.design); la reparación por esfuerzo encaja mejor con el trato de Coddvisor.

### Gaps
- No encontré mediciones comparando reparación pagada contra reparación por esfuerzo.
- No hallé ninguna app grande que use «X de los últimos 7 días» como regla documentada.

---

## 6. Visuales de progreso: anillos, calendario de calor, barras, niveles, celebraciones, resúmenes anuales, widgets

### Takeaway
Los visuales con cifras publicadas son pocos: la animación de hito de Duolingo (+1,7 %
retención a 7 días en nuevos), el widget de Duolingo (mejor retención, sin tamaño) y el
resumen anual de Spotify (200 M de personas en 24 h). El calendario de contribuciones de
GitHub sobrevivió a la eliminación de los contadores de racha.

### Cited Findings
- Animación de hito de racha: +1,7 % de aprendices nuevos activos a los 7 días — [Duolingo blog (2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/); diseño de la animación: [Duolingo blog, streak milestone design](https://blog.duolingo.com/streak-milestone-design-animation).
- Widget de inicio (jul-2022) y de pantalla de bloqueo con el número de la racha; diseñado para «ver, tocar y completar una lección» — [Duolingo blog, widget](https://blog.duolingo.com/duolingo-widget-feature/).
- Spotify Wrapped 2025: más de **200 millones** de usuarios comprometidos en 24 h (+19 % anual; en 2024 tomó ≈62 h) y más de **500 millones** de compartidos el primer día (+41 %). «Usuario comprometido» = vio al menos una historia — [Music Business Worldwide](https://www.musicbusinessworldwide.com/spotify-wrapped-campaign-hit-200m-engaged-users-in-24-hours-a-19-yoy-increase); [Music Week](https://www.musicweek.com/digital/read/spotify-wrapped-2025-was-biggest-ever-with-200-million-engaged-users/093178) (dato de la empresa). Totales posteriores (300 M+, 630 M compartidos) solo en prensa secundaria de 2026 — [Hypebeast (feb-2026)](https://hypebeast.com/de/2026/2/spotify-wrapped-drives-record-751-million-monthly-users). Wrapped 2024 llegó a 245 M — [Fast Company](https://www.fastcompany.com/91454685).
- Headspace publica su propio resumen anual (2025) — [Headspace, 2025 year in review](https://www.headspace.com/articles/headspace-2025-year-in-review).
- Strava: banners de racha en semanas 2–5 y en hitos — [Strava Support](https://support.strava.com/hc/en-us/articles/36553427481997-Streaks-on-Strava).
- Local Guides: niveles e insignias visibles por puntos — [Google Maps Help](https://support.google.com/maps/answer/6225851?hl=en).
- GitHub: el gráfico de contribuciones (mapa de calor anual) se mantuvo; en 2016 se quitaron los contadores de racha actual y más larga, y se empezaron a mostrar también contribuciones privadas — [The Next Web (29-may-2016)](https://thenextweb.com/news/github-streaks-dead-thank-the-sun-god).

### Inferences
- Para el registro de ventas, un calendario de calor del mes (cada día coloreado por ventas registradas) muestra constancia sin castigar el día perdido; el anillo diario sirve para la meta del día.
- Un resumen anual del negocio (estilo Wrapped: mejor día, producto estrella, días con ventas) es compartible y llega en diciembre, temporada alta del comercio en Perú.
- El widget con el número de la racha y la venta del día es la forma más barata de mantener la mecánica a la vista.

### Gaps
- No encontré cifras publicadas sobre confeti, vibración (háptica) o Live Activities aisladas.
- No hallé documentación de Apple/Google revisada aquí sobre widgets y Live Activities (límites de actualización); pendiente para la parte técnica.

---

## 7. Mecánicas retiradas o suavizadas y por qué

### Takeaway
GitHub quitó los contadores de racha (2016) por enfocarse en el trabajo y no en la duración;
un estudio posterior midió menos rachas largas y menos actividad de fin de semana.
Duolingo retiró el amuleto de fin de semana y cambió vidas por energía (2025) con críticas.
Snapchat agregó restauración tras años de críticas por presión. Headspace hizo la racha
opcional y Apple agregó la pausa.

### Cited Findings
- GitHub (may-2016) quitó los contadores de racha actual y más larga sin anuncio previo; explicación: la interfaz se centra «en el trabajo que hace, no en la duración de su actividad» — [The Next Web (2016)](https://thenextweb.com/news/github-streaks-dead-thank-the-sun-god). Crítica previa (abr-2016): quien trabaja todos los días salvo fines de semana nunca puede tener una racha larga — [GitHub issue isaacs/GitHub #627](https://github.com/isaacs/GitHub/issues/627). Defensa de la racha: [freeCodeCamp](https://www.freecodecamp.org/news/dont-break-the-chain-why-github-s-streaks-will-be-sorely-missed-by-many-4fff90bc2a38/).
- Moldon et al. (arXiv 2020, «How Gamification Affects Software Developers»): tras quitar los contadores, las rachas largas se abandonaron y se volvieron menos comunes, bajó la actividad de fin de semana y bajaron los días con una sola contribución — [arXiv 2006.02371](https://arxiv.org/abs/2006.02371); [resumen Never Work in Theory (2021)](https://neverworkintheory.org/2021/10/03/how-gamification-affects-software-developers.html) (estudio independiente).
- Duolingo: amuleto de fin de semana retirado (≈2021–2022) — [Duolingo Wiki (no oficial)](https://duolingo.fandom.com/wiki/Shop/Streak_freeze). Vidas reemplazadas por energía (jul-2025) por castigar errores; crítica de cobro — [Duolingo blog](https://blog.duolingo.com/duolingo-energy/); [PCWorld](https://www.pcworld.com/article/2924235/why-i-fell-out-of-love-with-duolingo.html).
- Duolingo carta Q4 2025: decidió priorizar crecimiento de usuarios sobre monetización tras fricción de monetización — [Duolingo carta Q4 2025](https://investors.duolingo.com/static-files/961ce633-3cee-49d0-bd7a-2c63731d45fb).
- Snapchat agregó restauración en 2023 con el mensaje «perder una racha no significa que la amistad se enfrió» — [Snap Newsroom (2023)](https://newsroom.snap.com/keep-the-streak-with-restore); crítica por presión en adolescentes — [EDRi (2026)](https://edri.org/our-work/new-study-reveals-how-young-people-are-influenced-by-gamification-features-on-snapchat/); [Psychology Today (2017)](https://psychologytoday.com/blog/lets-talk-tween/201703/caution-your-tween-may-be-stressing-over-snap-streaks).
- Apple agregó pausa de anillos y metas por día en watchOS 11 (2024) — [9to5Mac](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/); [BGR](https://bgr.com/tech/with-watchos-11-pausing-my-activity-rings-wont-make-me-feel-bad-about-myself-anymore/).
- Headspace: la racha se puede apagar — [Headspace Help](https://help.headspace.com/hc/en-us/articles/6096184071323-Updated-Profile).
- Usuarios abandonan la racha de Duolingo por presión — [Android Authority](https://www.androidauthority.com/reasons-give-up-duolingo-streak-3543009).

### Inferences
- El caso GitHub es el más cercano a Coddvisor: la racha cambió el comportamiento (actividad de fin de semana, contribuciones mínimas para no perderla). Riesgo en un negocio: registrar ventas ficticias o partir ventas para «cumplir»; la regla debe contar algo que no se pueda inflar sin dañar los datos (p. ej., caja cerrada, no número de tickets).
- La tendencia 2023–2025 de todas las empresas grandes es agregar perdón (pausa, restauración, racha opcional), no quitarlo.

### Gaps
- No encontré fuente oficial de que Duolingo haya cambiado o suavizado el tono de sus notificaciones por críticas.
- No hallé cifras de Snap sobre el efecto de la restauración en presión o uso.
