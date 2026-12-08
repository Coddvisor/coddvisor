# Modelo Canvas de Coddvisor

El plan de negocio de Coddvisor en una hoja: los nueve bloques del Canvas, en
orden de lectura, con cada nota marcada según lo que se sabe de ella. Detrás va
el análisis, con los gráficos y la calculadora del punto de equilibrio. Es un
documento de trabajo del equipo, para leer antes de hablar con un
inversionista.

## Qué hay en esta carpeta

| Archivo | Qué es |
|---|---|
| `index.html` | La página completa. Ábrala en el navegador; no necesita internet salvo para las letras |
| `Coddvisor-Modelo-Canvas-7-dic-2026.pdf` | La hoja impresa: el Canvas solo, en una página A4 horizontal |

La página tiene dos pestañas:

- **El Canvas en una hoja** (`#canvas`): los nueve bloques, con 41 notas.
  Hay 16 «Sabemos» (celeste), 20 «Suponemos» (ámbar) y 5 «Falta saber» (borde
  punteado). Debajo están «¿Cierra el modelo?», cómo se lee el Canvas y
  las cinco preguntas que siguen abiertas.
- **Los números detrás** (`#numeros`): ingresos, segmento, propuesta, socios,
  costos, las diez cosas que no cuadran y lo que hay que validar con los
  pilotos.

## Estado al 7-dic-2026

- **Publicado** en <https://claude.ai/artifact/CFNLXom3WWY9BjWiceTcUR>,
  abierto a quien tenga el enlace. Es la versión `1796688222-0e2d` del
  artefacto `5b161657-af2e-4f2b-93d7-f0d23f769922`, y `index.html` es esa
  misma versión.
- **El PDF** salió de esa versión. Cabe en una A4 con el texto de cada nota a
  10 px (unos 7.5 puntos).

## Versiones

| Versión | Fecha | Qué cambió |
|---|---|---|
| `1796688222-0e2d` | 7-dic-2026 | Se ajustó con el estudio del equipo sobre el Canvas de ocho empresas líderes. Relación con clientes: el negocio chico se instala solo, y el grande, acompañado. Canales: se suman los contadores y estudios contables. Fuentes de ingresos: al crecer, el negocio sube de plan, y no se cobra por comprobante suelto. «Cómo se lee» explica por qué cada nota dice de dónde sale. La hoja impresa tiene letra más grande |
| `1796686826-6f54` | 7-dic-2026 | Sin las condiciones de la ronda |
| `1796686416-3bd5` | 7-dic-2026 | El Canvas en una hoja primero, y el análisis detrás |

Del estudio se tomaron las ideas y no los nombres: la regla del repositorio
pide no nombrar a otras empresas ni ponerlas de ejemplo.

## Lo que decidió la fundadora

| Fecha | Decisión | Por qué |
|---|---|---|
| 7-dic-2026 | El Canvas es la primera vista y el análisis va en la segunda pestaña | El líder pidió el plan de negocio en una hoja, muy claro. La primera versión era un análisis largo y no servía para eso |
| 7-dic-2026 | Las condiciones de la ronda (montos, en qué se invierte, metas por tramo) no van en esta página. En su lugar dice «Las condiciones de la ronda se entregan aparte, a quien las pida» | La página es pública, y el enlace puede llegar a cualquiera |
| 7-dic-2026 | Se quedan la meta de 10 pilotos pagados al 31-mar-2027 y el gasto mensual (de S/ 10,700 a S/ 26,400) | Sin ellos no se puede responder si el modelo cierra |
| 7-dic-2026 | «Suponemos» va en ámbar, aunque la guía de marca reserva el ámbar para el gato sobre fondo oscuro | Se pidió un post-it de otro color para lo que no está probado |

## Cómo se hacen las cuentas

Están en el código de la página. Para seguirlas hacen falta tres cosas:

- **Ingreso medio por cliente, sin IGV:** S/ 99.15 al mes. Resulta de suponer
  que el 50 % de los clientes paga el plan de S/ 69, el 35 % el de S/ 129 y el
  15 % el de S/ 249, y de quitar el IGV a ese promedio. La mezcla es un
  supuesto.
- **Los costos de los proveedores se cuentan sin IGV**, igual que el ingreso,
  porque Coddvisor usará ese IGV como crédito fiscal.
- **El punto de equilibrio** es el gasto mensual dividido entre lo que deja
  cada cliente después de sus costos. Con los valores de partida hacen falta
  unos 824 clientes que paguen, o unos 425 si el comprobante va directo a
  SUNAT. Si se cuenta solo el ingreso, sin costos, son 267. Hoy pagan 0.

## Cómo se cambia

1. **Edite `index.html` en esta carpeta.** Esta carpeta es la fuente, y lo
   publicado sale de aquí.
2. **Respete lo que la plataforma no deja hacer** dentro del artefacto. No
   abre la ventana de imprimir, no descarga archivos ni muestra avisos. Copiar
   al portapapeles funciona solo desde un clic, y la página ya trae un cuadro
   de texto de respaldo para cuando falla.
3. **Saque el PDF y confirme que es una sola hoja.** Sirva la carpeta en su
   computadora:

   ```bash
   python3 -m http.server 8765 --bind 127.0.0.1
   ```

   Y en otra terminal:

   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=4000 --print-to-pdf="$PWD/Coddvisor-Modelo-Canvas.pdf" http://127.0.0.1:8765/index.html
   ```

   Si sale en dos hojas, revise las reglas `@media print` de la página. El pie
   y la segunda pestaña ya se ocultan al imprimir.
4. **Revíselo** en la computadora y en el celular, en modo claro y oscuro. El
   subagente `coddvisor-revisor` lo compara con el canon antes de publicar.
5. **Publique una versión nueva** del mismo artefacto con la herramienta de
   artefactos (`publish_files`). Lea primero la versión vigente con
   `get_artifact`, porque `base_version` tiene que ser esa. Como la página es
   pública, la herramienta pide además `shared_live: "public"` y
   `artifact_title: "Modelo Canvas de Coddvisor"`.
6. **Traiga aquí la versión publicada** y el PDF nuevo, en la misma
   solicitud, y anote el cambio en «Estado».

## Lo que sigue

1. **Rehacer «¿Cierra el modelo?» con la cotización de Lucode** (se espera
   para el 20-dic-2026). Cambia el costo de cada comprobante y, con él, el
   punto de equilibrio.
2. **Medir en los pilotos las dos formas de atender.** Hay que registrar las
   horas de cada negocio chico y de cada grande. Si el chico no se instala
   solo, cambia el costo de atención y, con él, el punto de equilibrio. La
   calculadora todavía usa las mismas horas para todos.
3. **Revisar los espacios internos estrechos** que marcó en la pantalla la
   revisión de diseño del 7-dic-2026.
4. **Cambiar cada «Suponemos» a «Sabemos»** a medida que los pilotos lo
   prueben, con la fuente y la fecha en la nota.
