# Contenidos de Talento: guías y artículos

Estado: borradores. Puesto al día el 22-dic-2026. Las guías salen desde enero
de 2027. Ninguna guía está publicada y ninguna pieza tiene revisión externa.

**Lo que hay en el sitio (`Coddvisor/web`), comprobado en vivo el
22-dic-2026.** Están publicadas las seis herramientas de quien busca trabajo,
todas en `/herramientas/`: `/herramientas/cv-sin-cuenta/`,
`/herramientas/mensaje-para-pedir-trabajo/`, `/herramientas/revise-una-oferta/`,
`/herramientas/prepare-su-entrevista/`, `/herramientas/aviso-a-un-familiar/` y
`/herramientas/compare-dos-ofertas/`, además de `/herramientas/arme-su-aviso/`
para el dueño y «¿Cuánto debo vender?». También están publicados los cinco
artículos del dueño TAL-N-13 a 17, en `/blog/`. Las guías siguen en borrador:
`/talento/guias/` y `/talento/` responden 404 hasta que se publique la primera
guía y la página `/talento/` de www (fase 0 del plan de tráfico, aprobada por
la fundadora el 22-dic-2026).

**La bandera que prende las invitaciones a Talento** vive en
`src/datos/talento.ts` de `Coddvisor/web` (`talento.abierto`), no en
`src/datos/navegacion.ts`, y sigue apagada. Lo que pide del lado de Talento
antes de prenderla está en la ronda R38
(`../rondas/r38-puentes-con-www/`) y, para volver al aviso después de
entrar, en la R30 (`../rondas/r30-enterarse-a-tiempo/`). (Puesto al día el 22-dic-2026: antes esta
página decía que cinco herramientas y los cinco artículos estaban escritos en
una rama sin publicar.)

## 1. Qué es esta carpeta

Aquí vive todo lo que se escribe para dar a conocer Talento por medio de
textos: las guías para quien busca trabajo y los artículos para el dueño de un
negocio que va a contratar. El plan de dónde sale cada pieza y por qué está en
`../propuestas/talento-contenidos.md` (14 guías para quien busca y 12
artículos para el dueño).

| Qué | Dónde |
|---|---|
| Guías para quien busca trabajo (público: persona) | `guias/` |
| Artículos para el dueño del negocio (público: negocio) | `negocios/` |
| Documentos de síntesis del equipo | Los de la sección 9, en esta misma carpeta |
| Informes de trabajo privados (demanda y hechos, inventario de www y otros) | `_trabajo/`. Son `*.local.md`: el repositorio los ignora y no se citan aquí |

El repositorio es público. Aquí no hay llaves, contraseñas ni documentos
privados. Tampoco se nombra, se compara ni se cita a otras empresas. Solo se
nombran Google, WhatsApp, Facebook, TikTok, Instagram y YouTube, y solo para
explicar cómo se usan. Las instituciones del Estado sí se nombran.

Las guías viven en una sección `/talento/` de www.coddvisor.com y los artículos
del dueño en `/blog/`: es la decisión 1 de
[decisiones-para-la-fundadora.md](decisiones-para-la-fundadora.md), tomada el
16-dic-2026. La sección está en el sitio desde el 21-dic-2026.

## 2. Cómo se lee el encabezado de una pieza

Toda pieza empieza con un encabezado entre dos líneas `---`, escrito en YAML.
Es lo que lee una persona que revisa y, más adelante, lo que leerá el sitio.

| Campo | Qué dice |
|---|---|
| `codigo` | El nombre fijo de la pieza. `TAL-G-nn` es una guía para quien busca trabajo, `TAL-N-nn` un artículo para el dueño. El número no es el de la propuesta: la correspondencia está en la sección 8 |
| `titulo` | El título que verá la persona. Debe sobrevivir a un cambio de cifra: no lleva montos |
| `descripcion` | La frase que sale bajo el título en Google. Hasta unos 160 caracteres |
| `busca` | Las frases que la gente escribe y que esta pieza debe contestar |
| `publico` | `persona` (quien busca trabajo) o `negocio` (quien contrata) |
| `ruta` | La dirección de destino, según la decisión 1 (sección 1) |
| `estado` | Dónde está en el ciclo de la sección 4 |
| `revision` | Qué revisión externa pide: `ninguna`, `abogado` o `abogado y contador` |
| `redactado` | La fecha en que se escribió |
| `cierto_hasta` | Hasta cuándo es cierto lo que dice la pieza y qué hecho la vence antes. Pasada esa fecha, la pieza no se publica ni se deja publicada sin releerla |
| `datos` | Cada cifra de ley que usa el texto, con su valor, su norma, su fecha de inicio y su enlace (sección 5) |
| `fuentes` | Cada fuente leída, con su enlace, la fecha de su norma y la fecha en que se leyó |

## 3. Cómo es el cuerpo

Bajo el título, mientras nadie de fuera la haya firmado, cada pieza dice «Sin
revisión externa todavía» (decisión 4).

Las guías siguen el mismo molde para que quien lee sepa dónde mirar:

1. **La respuesta corta**, arriba, con lo que la persona vino a saber.
2. Los pasos o el cuadro, con un ejemplo de oficio (ayudante de cocina, ventas,
   atención de mesas, almacén, reparto, limpieza). Los oficios se nombran sin
   sexo.
3. Errores comunes y preguntas frecuentes.
4. **Qué sigue**: enlaces a otras piezas. Cada guía enlaza a otras guías y no
   queda sin enlaces entrantes (sección 8).
5. Una línea que dice que Coddvisor Talento es un servicio privado y que nunca
   le pedirá dinero para postular, donde la pieza lo necesita.
6. Una invitación a Talento escrita como comentario `<!-- invitacion:talento -->`.
   Está apagada hasta que Talento abra del todo, sin lista de invitados (decisión 5). Se prende toda junta, no pieza por
   pieza.
7. **Para quien revisa**: la sección final. Junta lo que depende de una ley
   reciente o poco clara, lo que no se pudo confirmar y las afirmaciones que
   son criterio de Coddvisor y no de una autoridad. Es para quien revisa, no
   para quien lee: hay que quitarla o esconderla al publicar (todavía sin
   decidir con quien mantiene el sitio).

## 4. El ciclo de vida de una pieza

El campo `estado` dice una de estas cuatro frases, tal cual.

| Estado | Qué quiere decir | Para pasar al siguiente |
|---|---|---|
| `borrador` | Escrita, con las fuentes leídas por quien la redactó | Cada cifra de ley con su clave de dato. Ninguna fuente sin fecha de lectura. Ningún `[POR CONFIRMAR]` en el cuerpo: lo que no se confirmó se saca del texto o se pasa a «Para quien revisa». Enlaces internos que llegan a una pieza que existe. Una segunda lectura de quien no la escribió, con alguien sin contexto técnico |
| `verificado` | Cada afirmación se contrastó con su fuente oficial y la pieza cumple las reglas de la sección 7 | La firma de quien corresponde según la sección 6. Las piezas que no piden revisor (hoy TAL-G-01, -03, -04, -16 y -18 a -22, y TAL-N-13 a -17) pueden publicarse con la línea «Sin revisión externa todavía» |
| `con revisor` | Una persona real (abogado o contador) la firmó, con su nombre y la fecha. El sello exacto es la decisión 4 de [decisiones-para-la-fundadora.md](decisiones-para-la-fundadora.md). | Publicarla |
| `publicado en www` | Está en www.coddvisor.com, con su fecha de verificación a la vista | Fin: las guías no se mudan (decisión 1) |

Una pieza vuelve a `verificado` y pierde su sello en cuanto se cumple su
`cierto_hasta`, cambia un dato de su lista o sale una norma nueva. Un sello
viejo engaña más que no tener sello.

Nada de riesgo medio o alto, ni nada que pida abogado o contador, se publica sin
revisor. La línea «Sin revisión externa todavía» no lo permite (decisión 4).

## 5. La regla de los datos: `{dato=clave}`

Ninguna cifra, plazo ni norma se escribe suelta. Se escribe así:

```
[S/ 1,230]{dato=rmv}
```

El texto entre corchetes es lo que lee la persona. La clave entre llaves dice
de qué dato viene. Esa clave se declara en el encabezado, en la lista `datos`,
con cinco campos: `clave`, `valor`, `norma`, `vigente_desde` y `url`. Cuando la
ley cambie, el dato se cambia en un solo lugar y el texto sigue a la clave.

Reglas:

- Vale para toda cifra de ley: sueldo mínimo, jornada, porcentajes, plazos,
  edades, vigencias y fechas de una norma. No vale para un consejo («llegue
  10 a 15 minutos antes»): ese debe decir que es consejo de Coddvisor.
- Un ejemplo con números inventados dice «ejemplo inventado» y no lleva clave.
- Si no se pudo leer la norma o su fecha, se escribe `[POR CONFIRMAR]` en lugar
  de inventar, en el campo del dato o en «Para quien revisa». Ninguna fuente
  secundaria (un medio de prensa o un estudio) sostiene sola una cifra.
- Cada clave declarada se usa en el texto y cada clave usada está declarada.
  Hoy las 18 piezas cumplen eso.
- **Un mismo hecho lleva una misma clave en todas las piezas.** Hoy cada pieza
  repite la declaración en su propio encabezado, así que una ley que cambia
  obliga a corregir todas las piezas que la declaran. Las claves compartidas
  son estas:

| Clave | Piezas que la declaran |
|---|---|
| `rmv` | TAL-G-08, TAL-G-11, TAL-G-12, TAL-G-13, TAL-G-15, TAL-N-01 |
| `jornada_maxima` | TAL-G-11, TAL-G-12, TAL-G-13, TAL-G-15, TAL-N-01 |
| `rmv_segundo_tramo` | TAL-G-08, TAL-G-15, TAL-N-01 |
| `cul_vigencia` | TAL-G-06, TAL-G-07 |
| `cul_costo` | TAL-G-06, TAL-G-07 |
| `carnet_vigencia_alimentos`, `carnet_vigencia_otros` | TAL-G-06, TAL-G-14 |
| `plazo_constancia_baja_t_registro` | TAL-G-09, TAL-G-10 |
| `plazo_copia_contrato` | TAL-G-13, TAL-G-15 |
| `plazo_liquidacion` | TAL-G-09, TAL-G-13 |
| `jornada_minima` | TAL-G-11, TAL-G-13 |
| `vacaciones_dias_general`, `vacaciones_dias_mype`, `pequena_cts`, `pequena_gratificacion`, `despido_arbitrario_general`, `ley_32353_vigencia` | TAL-G-09, TAL-G-12 |

Las cifras de las piezas que comparten clave coinciden. Lo que difiere entre
piezas es la redacción del valor y de `vigente_desde`. El día que exista un
catálogo único de datos, las piezas solo citarán la clave.

## 6. Quién revisa qué

| Riesgo | Qué trae | Quién lo revisa | Piezas |
|---|---|---|---|
| Bajo | Consejo práctico con pocas cifras de ley | Una persona de Coddvisor lee las afirmaciones. Si trae alguna cifra de ley o una recomendación de SUNAFIL, una revisión ligera de abogado | TAL-G-01, TAL-G-03, TAL-G-04, TAL-G-06, TAL-G-16, TAL-G-18 a 22, TAL-N-01, TAL-N-02, TAL-N-13 a 17 |
| Medio | Cita normas o plazos con fuente oficial leída | Abogado laboral, con nombre y fecha | TAL-G-02, TAL-G-05, TAL-G-07, TAL-G-10, TAL-G-11, TAL-G-13, TAL-G-14, TAL-G-15 |
| Alto | Dice lo que le toca a la persona por ley, depende del tamaño del negocio, de una ley sin reglamento o de una reforma que empieza | Abogado laboral y contador. No se publica sin ambos | TAL-G-08, TAL-G-09, TAL-G-12 |

Desde el 16-dic-2026, TAL-G-01, -03, -04 y -16 no traen cifras ni normas de
ley ni recomendaciones de SUNAFIL, y por eso no piden revisor. TAL-G-18 a 22 y
TAL-N-13 a 17 (21-dic-2026) se escribieron igual: son consejo de Coddvisor, sin
cifras de ley ni normas. Para publicar una cifra en cualquiera de ellas, la
pieza vuelve a pedir abogado.

La segunda lectura de TAL-G-01, -03, -04 y -16 (21-dic-2026) la hizo un modelo,
no una persona, y sus correcciones ya están en las piezas. **Antes de pasar una
guía a `verificado`, una persona la lee**: la plantilla del sitio afirma que el
equipo la leyó. TAL-G-18 a 22 y TAL-N-13 a 17 no tienen segunda lectura.

El riesgo está declarado en la sección «Para quien revisa» de algunas piezas. En las demás lo asignó la revisión del
15-dic-2026 con el criterio de la tabla y lleva un asterisco en el índice:
corrígalo quien revise si no está de acuerdo.

Quién escribe, quién revisa y quién publica cada pieza es la decisión 3 de
[decisiones-para-la-fundadora.md](decisiones-para-la-fundadora.md), todavía sin
respuesta. Sobre el revisor legal y contable (decisión 2) se decidió pedir
cotizaciones: mientras nadie firme, nada de riesgo medio o alto pasa de
`verificado`.

Nada de esto es asesoría legal. Lo que dependa de una ley reciente o poco
clara se marca en «Para quien revisa» y no se afirma en el cuerpo.

El 23-dic-2026 la fundadora leyó TAL-G-01, -03, -04, -16 y -18 a -22 y las
aprobó: pasaron a `verificado`. Antes tuvieron una segunda lectura, hecha por
un modelo, con 13 arreglos.

## 7. Reglas de redacción que se revisan en cada pieza

- Español. Trato de usted. Frases cortas, sin jerga. Toda sigla se explica en
  su primer uso (CTS, AFP, ONP, CUL, RMV y las demás).
- A quien busca trabajo nunca se le dice «gratis»: se le dice «no le cuesta
  nada». La palabra vale solo para el dueño del negocio, y solo mientras la
  zona no esté llena.
- Sin punto medio como separador.
- Los oficios se nombran sin sexo.
- Nunca se dice que una oferta o un negocio es «seguro». Nunca se promete que
  Talento consigue trabajo. Nunca se pide dinero, la foto del DNI ni datos de
  terceros.
- Cada pieza dice hasta cuándo es cierta (`cierto_hasta`).

## 8. Índice de piezas

El asterisco en el riesgo quiere decir que lo asignó la revisión del
15-dic-2026 y la pieza no lo declara. Las palabras son las del cuerpo, sin el
encabezado, sin «Para quien revisa» y sin los comentarios.

| Código | Título | Ruta de destino | Riesgo | Revisión que necesita | Palabras | Estado | Cierto hasta |
|---|---|---|---|---|---|---|---|
| TAL-G-01 | [Cómo pedir trabajo por WhatsApp: mensajes para copiar](guias/pedir-trabajo-por-whatsapp.md) | `/talento/guias/pedir-trabajo-por-whatsapp/` | bajo* | Ninguna externa (lectura interna) | 1,168 | verificado | 2027-06-30 |
| TAL-G-02 | [Señales de una oferta de trabajo falsa](guias/senales-de-una-oferta-falsa.md) | `/talento/guias/senales-de-una-oferta-falsa/` | medio* | Abogado | 1,072 | borrador | 2027-03-31 |
| TAL-G-03 | [Su CV en el celular, paso a paso, sin experiencia](guias/cv-en-el-celular-sin-experiencia.md) | `/talento/guias/cv-en-el-celular-sin-experiencia/` | bajo* | Ninguna externa (lectura interna) | 1,630 | verificado | 2027-06-30 |
| TAL-G-04 | [Cómo responder «hábleme de usted» en una entrevista](guias/hableme-de-usted-como-responder.md) | `/talento/guias/hableme-de-usted-como-responder/` | bajo* | Ninguna externa (lectura interna) | 1,133 | verificado | 2027-06-30 |
| TAL-G-05 | [Qué le preguntarán en la entrevista, según su oficio](guias/preguntas-de-entrevista-por-oficio.md) | `/talento/guias/preguntas-de-entrevista-por-oficio/` | medio* | Abogado | 1,246 | borrador | 2027-06-30 |
| TAL-G-06 | [Qué llevar y qué ponerse para la entrevista de trabajo](guias/que-llevar-y-que-ponerse-a-la-entrevista.md) | `/talento/guias/que-llevar-y-que-ponerse-a-la-entrevista/` | bajo | Abogado (ligera) | 1,324 | borrador | 2027-06-30 |
| TAL-G-07 | [Certijoven y Certiadulto: qué es el CUL y cómo sacarlo](guias/certificado-unico-laboral.md) | `/talento/guias/certificado-unico-laboral/` | medio | Abogado | 1,235 | borrador | 2027-06-15 |
| TAL-G-08 | [Su primer trabajo en planilla: boleta, descuentos, AFP u ONP](guias/primer-trabajo-en-planilla-boleta-y-descuentos.md) | `/talento/guias/primer-trabajo-en-planilla-boleta-y-descuentos/` | alto* | Abogado y contador | 1,371 | borrador | 2027-05-31 |
| TAL-G-09 | [Cuando deja un trabajo: liquidación y vacaciones truncas](guias/liquidacion-y-vacaciones-al-dejar-un-trabajo.md) | `/talento/guias/liquidacion-y-vacaciones-al-dejar-un-trabajo/` | alto* | Abogado y contador | 1,363 | borrador | 2027-06-30 |
| TAL-G-10 | [Certificado de trabajo: qué es y cómo pedirlo](guias/certificado-de-trabajo.md) | `/talento/guias/certificado-de-trabajo/` | medio* | Abogado | 1,123 | borrador | 2027-06-30 |
| TAL-G-11 | [Medio tiempo: cuántas horas son y qué le toca](guias/medio-tiempo-cuantas-horas-y-que-le-toca.md) | `/talento/guias/medio-tiempo-cuantas-horas-y-que-le-toca/` | medio* | Abogado | 1,261 | borrador | 2027-06-30 |
| TAL-G-12 | [Microempresa o pequeña empresa: lo que le toca](guias/trabaja-en-una-microempresa-lo-que-le-toca.md) | `/talento/guias/trabaja-en-una-microempresa-lo-que-le-toca/` | alto | Abogado y contador | 1,370 | borrador | 2027-03-15 |
| TAL-G-13 | [Trabajos de temporada: verano, escolar y Navidad](guias/trabajos-de-temporada.md) | `/talento/guias/trabajos-de-temporada/` | medio | Abogado | 1,378 | borrador | 2027-06-30 |
| TAL-G-14 | [Carnet de sanidad: dónde sacarlo y cuánto cuesta](guias/carnet-de-sanidad.md) | `/talento/guias/carnet-de-sanidad/` | medio | Abogado | 1,174 | borrador | 2027-06-15 |
| TAL-G-15 | [Cómo leer un aviso de trabajo: sueldo, horario y días](guias/como-leer-un-aviso-de-trabajo.md) | `/talento/guias/como-leer-un-aviso-de-trabajo/` | medio* | Abogado | 1,299 | borrador | 2027-06-30 |
| TAL-N-01 | [Cómo escribir un aviso de trabajo que traiga a la persona correcta](negocios/escribir-un-aviso-de-trabajo.md) | `/blog/escribir-un-aviso-de-trabajo/` | bajo* | Abogado (ligera) | 1,267 | borrador | 2027-06-30 |
| TAL-N-02 | [Qué preguntar en una entrevista de trabajo y qué no](negocios/que-preguntar-en-una-entrevista-y-que-no.md) | `/blog/que-preguntar-en-una-entrevista/` | bajo* | Abogado (ligera) | 1,369 | borrador | 2027-06-30 |
| TAL-G-16 | [«¿Por qué deberíamos contratarlo?» y otras preguntas difíciles de entrevista](guias/preguntas-dificiles-de-entrevista.md) | `/talento/guias/preguntas-dificiles-de-entrevista/` | bajo | Ninguna externa (lectura interna) | 1,171 | verificado | 2027-12-31 |
| TAL-G-17 | [Carta de renuncia: cómo escribirla y entregarla](guias/carta-de-renuncia.md) | `/talento/guias/carta-de-renuncia/` | medio* | Abogado | 1,403 | borrador | 2027-06-30 |
| TAL-N-03 | [Periodo de prueba: cuánto dura y cómo terminarlo bien](negocios/periodo-de-prueba.md) | `/blog/periodo-de-prueba/` | medio* | Abogado | 1,546 | borrador | 2027-06-30 |
| TAL-N-04 | [Su primer trabajador, paso a paso](negocios/su-primer-trabajador.md) | `/blog/su-primer-trabajador/` | medio* | Abogado y contador | 1,608 | borrador | 2027-06-30 |
| TAL-N-05 | [Cómo fijar el sueldo de su aviso](negocios/sueldo-de-su-aviso.md) | `/blog/sueldo-de-su-aviso/` | medio | Abogado y contador | 1,628 | borrador | 2027-06-30 |
| TAL-N-06 | [Sueldo mínimo por día y por hora (sección para ampliar el artículo existente)](negocios/sueldo-minimo-por-dia-y-por-hora.md) | `amplía `/blog/sueldo-minimo/`` | medio* | Abogado y contador | 1,461 | borrador | 2027-06-30 |
| TAL-N-07 | [Contrato de trabajo para su negocio: cuál usar y qué debe decir](negocios/contrato-de-trabajo-para-su-negocio.md) | `/blog/contrato-de-trabajo/` | medio* | Abogado | 1,729 | borrador | 2027-06-30 |
| TAL-N-08 | [¿Planilla o recibo por honorarios? Cuándo es cada uno](negocios/planilla-o-recibo-por-honorarios.md) | `/blog/planilla-o-recibo-por-honorarios/` | medio* | Abogado y contador | 1,714 | borrador | 2027-06-30 |
| TAL-N-09 | [¿Puedo estar en el Nuevo RUS si tengo trabajadores?](negocios/nuevo-rus-con-trabajadores.md) | `/blog/nuevo-rus-con-trabajadores/` | medio* | Abogado y contador | 1,736 | borrador | 2027-06-30 |
| TAL-N-10 | [Contratar para Navidad u otra temporada: contrato, plazos y qué pagar al terminar](negocios/contratar-para-navidad-o-temporada.md) | `/blog/contratar-para-navidad-o-temporada/` | medio* | Abogado y contador | 1,724 | borrador | 2027-06-30 |
| TAL-N-11 | [Practicantes en su negocio: convenio, pago y cuándo es trabajador](negocios/practicantes-en-su-negocio.md) | `/blog/practicantes-en-su-negocio/` | medio* | Abogado y contador | 1,717 | borrador | 2027-06-30 |
| TAL-N-12 | [¿Su negocio necesita SCTR? Qué es, quién lo paga y cómo se contrata](negocios/sctr-su-negocio-lo-necesita.md) | `/blog/sctr-su-negocio-lo-necesita/` | medio* | Abogado y contador | 1,732 | borrador | 2027-06-30 |
| TAL-G-18 | [Cómo organizar su búsqueda de trabajo en una semana](guias/organizar-la-busqueda-en-una-semana.md) | `/talento/guias/organizar-la-busqueda-en-una-semana/` | bajo* | Ninguna externa (lectura interna) | 808 | verificado | 2027-12-31 |
| TAL-G-19 | [Qué hacer si no le contestan cuando pide trabajo](guias/que-hacer-si-no-le-contestan.md) | `/talento/guias/que-hacer-si-no-le-contestan/` | bajo* | Ninguna externa (lectura interna) | 847 | verificado | 2027-12-31 |
| TAL-G-20 | [Su primer día de trabajo: qué hacer y qué preguntar](guias/primer-dia-de-trabajo.md) | `/talento/guias/primer-dia-de-trabajo/` | bajo* | Ninguna externa (lectura interna) | 845 | verificado | 2027-12-31 |
| TAL-G-21 | [La entrevista por llamada, videollamada o audios](guias/entrevista-por-llamada-videollamada-o-audios.md) | `/talento/guias/entrevista-por-llamada-videollamada-o-audios/` | bajo* | Ninguna externa (lectura interna) | 779 | verificado | 2027-12-31 |
| TAL-G-22 | [Cómo pedir una referencia y contar lo que hizo sin trabajo formal](guias/referencia-y-experiencia-sin-trabajo-formal.md) | `/talento/guias/referencia-y-experiencia-sin-trabajo-formal/` | bajo* | Ninguna externa (lectura interna) | 852 | verificado | 2027-12-31 |
| TAL-N-13 | [El cartel «Se necesita personal» que sí trae gente](negocios/cartel-se-necesita-personal.md) | `/blog/cartel-se-necesita-personal/` | bajo* | Ninguna externa (lectura interna) | 942 | borrador | 2027-12-31 |
| TAL-N-14 | [Cómo responder a quienes le escriben para postular](negocios/responder-a-quienes-postulan.md) | `/blog/responder-a-quienes-postulan/` | bajo* | Ninguna externa (lectura interna) | 855 | borrador | 2027-12-31 |
| TAL-N-15 | [Cómo hacer una entrevista de trabajo corta y justa](negocios/entrevista-corta-y-justa.md) | `/blog/entrevista-corta-y-justa/` | bajo* | Ninguna externa (lectura interna) | 833 | borrador | 2027-12-31 |
| TAL-N-16 | [El primer día de su nuevo integrante: qué preparar y qué hacer](negocios/primer-dia-de-su-nuevo-integrante.md) | `/blog/primer-dia-de-su-nuevo-integrante/` | bajo* | Ninguna externa (lectura interna) | 807 | borrador | 2027-12-31 |
| TAL-N-17 | [Cómo lograr que su nuevo integrante se quede pasado el primer mes](negocios/que-se-quede-despues-del-primer-mes.md) | `/blog/que-se-quede-despues-del-primer-mes/` | bajo* | Ninguna externa (lectura interna) | 797 | borrador | 2027-12-31 |

Total: 39 piezas, unas 49,500 palabras. La sección sobre la CTS de TAL-G-09
se reescribió el 20-dic-2026 con lo que rige desde el 1-ene-2027.

## 9. Documentos de síntesis

Son documentos del equipo, no piezas para publicar. Cada uno tiene su propio
encabezado.

| Documento | Para qué sirve |
|---|---|
| [decisiones-para-la-fundadora.md](decisiones-para-la-fundadora.md) | Las decisiones que solo la fundadora puede tomar para que el contenido avance, cada una con su opción recomendada y lo que se ejecuta si no responde |
| [apuestas-12-semanas.md](apuestas-12-semanas.md) | Las apuestas de las primeras 12 semanas desde el 4-ene-2027, quién las hace, cuándo se abandonan y con qué dato se miden |
| [arreglos-www.md](arreglos-www.md) | El pedido para el repositorio `Coddvisor/web`: diez arreglos, la decisión sobre el cierre de los 25 artículos y la sección `/talento/` |
| [entrega-www/LEEME.md](entrega-www/LEEME.md) | Registro de la primera entrega al sitio (la sección `/talento/guias/` y tres herramientas), que viajó como 22 parches. Ya está unida en `Coddvisor/web`: no hay que aplicarlos de nuevo |
| [paquete-para-el-revisor.md](paquete-para-el-revisor.md) | Lo que se manda a cotizar al abogado laboral y al contador: las dudas de las 25 piezas que piden revisor, agrupadas por norma y en tandas |
| [herramientas-gratuitas.md](herramientas-gratuitas.md) | Las herramientas que no le cuestan nada a quien las usa: cuáles hacer, cuáles no y en qué orden |

## 10. Cobertura frente al plan

Se comparó con `../propuestas/talento-contenidos.md` y con el mapa de demanda
de los informes privados. La comparación de temas con las páginas de www se
hizo por tema, no línea por línea.

### Guías para quien busca trabajo: 13 de las 14 existen, más 9 que el plan no numera

| N.º del plan | Tema | Pieza |
|---|---|---|
| 1 | Cuánto pagan por su oficio en su ciudad | **Falta.** No se escribe hasta tener sueldos de avisos de Talento o una fuente oficial: antes, solo el mínimo legal |
| 2 | Microempresa o pequeña empresa: lo que le toca | TAL-G-12 |
| 3 | El Certificado Único Laboral | TAL-G-07 |
| 4 | «Hábleme de usted» | TAL-G-04 |
| 5 | Entrevista para su oficio | TAL-G-05 |
| 6 | Primer trabajo en planilla | TAL-G-08 |
| 7 | Liquidación y vacaciones truncas | TAL-G-09 |
| 8 | Certificado de trabajo | TAL-G-10 |
| 9 | Carnet de sanidad | TAL-G-14. El plan pide una tabla por ciudad; la guía enseña a buscar el precio en la municipalidad. La tabla espera ciudades verificadas |
| 10 | Medio tiempo | TAL-G-11 |
| 11 | Pedir trabajo por WhatsApp | TAL-G-01 |
| 12 | Qué llevar y qué ponerse | TAL-G-06 |
| 13 | Trabajos de temporada | TAL-G-13 |
| 14 | CV en el celular sin experiencia | TAL-G-03 |
| sin número | Señales de una oferta falsa | TAL-G-02 (del plan de «las primeras semanas» y de la guía contra estafas) |
| sin número | Cómo leer un aviso de trabajo | TAL-G-15 (de «las primeras semanas») |
| sin número | Preguntas difíciles de entrevista | TAL-G-16 (pedida el 16-dic-2026) |
| sin número | Carta de renuncia | TAL-G-17 (20-dic-2026) |
| sin número | Organizar la búsqueda en una semana | TAL-G-18 (21-dic-2026) |
| sin número | Qué hacer si no le contestan | TAL-G-19 (21-dic-2026) |
| sin número | El primer día de trabajo | TAL-G-20 (21-dic-2026) |
| sin número | Entrevista por llamada, videollamada o audios | TAL-G-21 (21-dic-2026) |
| sin número | Pedir una referencia y contar experiencia sin trabajo formal | TAL-G-22 (21-dic-2026) |

### Artículos para el dueño: los 12 existen (TAL-N-06 es una sección, no una página), más 5 fuera del plan

| N.º del plan | Tema | Pieza |
|---|---|---|
| 1 | Su primer trabajador, paso a paso | TAL-N-04 |
| 2 | Cómo escribir un aviso de trabajo | TAL-N-01 |
| 3 | Cómo fijar el sueldo de su aviso | TAL-N-05. Sin sueldos de mercado hasta tener datos propios |
| 4 | Contrato de trabajo para su negocio | TAL-N-07. Sin modelo para firmar: ese solo sale si lo revisa un abogado |
| 5 | ¿Planilla o recibo por honorarios? | TAL-N-08 |
| 6 | Periodo de prueba | TAL-N-03 |
| 7 | ¿Nuevo RUS con trabajadores? | TAL-N-09. Lo revisa un contador |
| 8 | Contratar para Navidad u otra temporada | TAL-N-10. Se publica para la campaña de 2027 |
| 9 | Qué preguntar en una entrevista, y qué no | TAL-N-02 |
| 10 | Practicantes en su negocio | TAL-N-11 |
| 11 | ¿Su negocio necesita SCTR? | TAL-N-12. Sin precios |
| 12 | Cuánto es lo mínimo por día o por hora | TAL-N-06: una sección para pegar en el artículo de sueldo mínimo que ya existe en www, no una página nueva |

Fuera del plan, sin ley (21-dic-2026): el cartel «Se necesita personal»
(TAL-N-13), cómo responder a quienes postulan (TAL-N-14), la entrevista corta y
justa (TAL-N-15), el primer día del nuevo integrante (TAL-N-16) y que se quede
pasado el primer mes (TAL-N-17).

### Temas fuera del plan que la demanda muestra

Carta de renuncia, horas extras (guía del lado de quien trabaja), cómo
denunciar a un negocio (hoy está repartido en TAL-G-09, -12 y -13), Seguro Vida
Ley del lado de quien trabaja y trabajadora del hogar. El BonoMYPE y el retiro
de la CTS de 2026 vencen el 31-dic-2026: no vale la pena escribirlos. Una guía
de trabajo para menores de edad no corresponde mientras Talento sea solo para
mayores de 18 años.

### Piezas que se superponen con páginas de www

| Pieza | Página de www | Qué hacer |
|---|---|---|
| TAL-G-11 | `/blog/medio-tiempo/` (misma búsqueda, el dueño) | Un solo hecho en las dos: la regla de las 4 horas. Cada página enlaza a la otra con su propio ángulo. TAL-G-11 ya enlaza; falta el enlace de vuelta |
| TAL-G-09 | `/blog/liquidacion/` y las calculadoras de vacaciones, CTS y gratificación | No competir con la calculadora: enlazarla desde la guía. Hoy TAL-G-09 no enlaza a ninguna |
| TAL-G-12 | `/blog/remype/` y `/blog/subsidio-microempresas/` | Mismo hecho del registro de micro y pequeñas empresas: una sola redacción de la regla, y enlaces cruzados |
| TAL-G-10, TAL-G-13 | `/blog/t-registro/` | El alta y la baja en el T-Registro se explican en www para el dueño; enlazar |
| TAL-G-15 | `/blog/sueldos-billetera/` | Mismo dato (`pago_entidad_elegida`): que digan lo mismo |
| TAL-G-08 | `/blog/boleta-con-dni/` y `/blog/boleta-o-factura/` | No es el mismo tema (esas son boletas de venta), pero la palabra «boleta» pelea: el título y las frases de TAL-G-08 deben decir «boleta de pago» |
| TAL-N-01 | `/blog/sueldo-minimo/` | Repiten el sueldo mínimo. TAL-N-01 ya lo enlaza |
| TAL-N-02 | ninguna | Sin superposición |

### Enlaces internos

- Entre guías: todos los enlaces a otras guías llegan a una pieza que existe, y
  cada guía recibe al menos un enlace de otra. El `/talento/guias/` que
  aparece en TAL-G-02 y TAL-G-11 es la página de índice de la sección, que
  todavía no existe.
- TAL-G-01, -03, -04 y -16 se publican juntas: enlazan entre sí y al artículo
  de sueldo mínimo de www. TAL-G-18 a 22 las enlazan: se publican con ellas o
  después. TAL-N-13 a 17 se enlazan entre sí y van juntos.
- Las herramientas quedaron en `/herramientas/…`, no en
  `/talento/herramientas/…`, y los enlaces de las guías ya apuntan ahí (cambio
  del 21-dic-2026). La única que falta construir es «Pida su certificado de
  trabajo» (TAL-G-10): no está en la lista de herramientas del plan, es una
  idea de [herramientas-gratuitas.md](herramientas-gratuitas.md). Si se
  construye, va en `/herramientas/pida-su-certificado-de-trabajo/`, como las
  demás, y el enlace de TAL-G-10, que todavía dice
  `/talento/herramientas/pida-su-certificado-de-trabajo/`, se corrige antes de
  publicar la guía (cambio del 22-dic-2026: no hay índice
  `/talento/herramientas/` y las herramientas no se mudan).
- Enlaces de TAL-N-01 y TAL-N-02 a artículos que todavía no existen en el
  sitio: `/blog/su-primer-trabajador/` y `/blog/sueldo-de-su-aviso/`.
- Faltan enlaces de las guías a los artículos de www que tratan lo mismo desde
  el lado del dueño, y de esos artículos a las guías. Entran con la invitación
  a Talento ([arreglos-www.md](arreglos-www.md)).
- Las guías mezclan enlaces relativos (`../otra-guia/`) y absolutos
  (`/talento/guias/otra-guia/`). Hay que dejar un solo estilo al publicar.

### Lo que sigue abierto en las reglas

- La palabra «Yape» aparece en TAL-G-05, -06, -14 y -15 para explicar cómo se
  cobra o se paga. El `CLAUDE.md` de la raíz permite nombrar un medio de pago
  cuando hace falta para explicar cómo usarlo; la lista corta de esta página
  no lo nombra. Decídalo la fundadora.
- TAL-G-06 dice que el reglamento del CUL se publicó el 30-dic-2023, y TAL-G-07
  dice que esa fecha está por confirmar. Hay que dejar la misma fecha en las
  dos, con la edición de El Peruano a la vista.
- Quedan 43 marcas `[POR CONFIRMAR]` en el cuerpo de las piezas (las que más:
  TAL-G-12 con 11 y TAL-G-09 con 8). Ninguna pieza pasa a `verificado` con una.
- Un `[POR CONFIRMAR]` en el cuerpo es visible para quien lee: no puede
  publicarse.
