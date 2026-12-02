# REA en Coddvisor

REA ([github.com/morluto/rea](https://github.com/morluto/rea), licencia MIT)
inspecciona programas sin su código fuente: páginas web, aplicaciones de
JavaScript y Electron, APK, bases locales, tráfico grabado y binarios nativos.
Analiza en esta computadora y devuelve cada conclusión con su evidencia, sus
límites y lo que no sabe.

## Cómo está instalado

- `.mcp.json`, en la raíz del proyecto, arranca el servidor `rea` con versión
  fija (`npx -y rea-agents@<versión> mcp`). `.claude/settings.json` lo aprueba
  para todos; la primera vez npm descarga el paquete (unos 200 MB). Un flujo
  semanal propone cada versión nueva (`.claude/LEEME.md`, «REA, el servidor de
  análisis»).
- REA pide el Node que dice `node` en `.claude/hooks/rea.json`. Con uno que no
  alcanza, el servidor no arranca y sus herramientas no aparecen; `npm run
  verificar` lo avisa. Revise con `node --version`.
- No corra `rea setup` ni `npx rea-agents setup`: cambian la configuración
  global de esta computadora. El proyecto ya lo registra en `.mcp.json`.
- Si las herramientas `mcp__rea__...` no aparecen: Node viejo, una carpeta que
  Claude Code todavía no marcó como de confianza o una sesión que arrancó antes
  del cambio. Dígale a la persona cuál
  es, en vez de instalar cosas por su cuenta.

## Lo que pregunta la pared

La pared de Coddvisor (`.claude/hooks/pared-reglas.mjs`) deja abiertas las
herramientas de REA que analizan, y pregunta las que REA marca como
destructivas (`.claude/hooks/rea.json`): las que corren el programa que se
analiza, cambian un teléfono conectado o borran lo que REA guardó, como
`capture_browser_scenario`, `observe_web_execution`, `open_binary`,
`install_adb_package` o `export_evidence_bundle`. También pregunta si una ruta
que recibe toca los archivos de la pared. Cuando pregunte, explíquele a la
persona qué va a correr y por qué hace falta.

## La guía que trae REA

REA trae su propia guía, que corresponde a la versión instalada:

- `search_guidance` y `read_guidance_section`: buscan y leen su documentación.
- `guided_workflows`: lista sus recorridos guiados, entre ellos
  `investigate_feature`, que es justo el de esta skill.

Úselos cuando una herramienta no se comporte como dice esta página.

## Cómo leer lo que devuelve

- Cada resultado trae un identificador de evidencia. Cítelo en la
  especificación.
- En capturas grandes pida `detail: "summary"` y después
  `inspect_analysis_view` con la parte que necesita (rutas, scripts, red).
  Una página puede pesar varios MB completa.
- Copie las `limitations` y los `unknowns` a la sección «Lo que no se sabe».
  Que REA no observara algo no prueba que no exista.

## Qué herramienta va con cada caso

### Una página o un sistema web (la parte que corre en el navegador)

REA no abre el navegador: se conecta a uno que usted abre con un puerto de
depuración y un **perfil aparte**, sin las sesiones de la persona:

```bash
open -na "Google Chrome" --args --remote-debugging-port=9222 --user-data-dir=/tmp/coddvisor-navegador-rea
```

El puerto queda solo en esta computadora. Si hace falta, la persona inicia
sesión con su propia cuenta en esa ventana. Ciérrela al terminar.

1. `list_browser_targets` con `http://127.0.0.1:9222`: qué pestañas hay.
2. `inspect_web_page`: estructura, scripts, recursos, red y consola de la
   página abierta. Empiece con `detail: "summary"`.
3. `analyze_web_bundle`: trozos del JavaScript, rutas y llamadas a la API
   candidatas, librerías reconocidas y, si el sitio publica mapas de fuente, el
   código original.
4. `export_web_scripts`, `trace_web_module_imports` y
   `trace_web_source_location`: bajar los scripts a la carpeta de la
   investigación y seguir de dónde viene una pieza.
5. `inspect_web_event_listeners`: qué funciones escuchan los eventos de un
   elemento (por ejemplo, el botón que se estudia), sin dispararlos.
6. `observe_web_session`: abre una ventana de tiempo mientras la persona hace
   la acción en el navegador, y registra navegación y cambios.
7. `compare_web_captures`: compara dos capturas (antes y después, o dos
   versiones del producto).

### Tráfico grabado

Si la persona exporta un HAR desde las herramientas del navegador:
`inspect_web_network_capture`, y `compare_static_and_observed_endpoints` para
cruzarlo con las rutas que encontró `analyze_web_bundle`. Un HAR trae cookies y
llaves de la sesión: guárdelo solo en la carpeta de la investigación y bórrelo
cuando ya no haga falta.

### Una app de escritorio hecha con JavaScript (Electron)

- `inspect_desktop_application` con la carpeta de la app, si no se sabe de qué
  está hecha.
- `analyze_javascript_application` con el `app.asar` (en macOS, dentro de
  `/Applications/<App>.app/Contents/Resources/`) o con la carpeta extraída.
- `trace_application_feature` con una semilla literal: un texto que se ve en
  pantalla o el nombre de un evento. Sigue la función por todo el grafo.
- `recover_javascript_sources` e `inspect_electron_fuses` cuando hagan falta.

### Una app Android

- Saque el APK de un teléfono propio (`pull_adb_package`) o de la fuente
  oficial. Nunca de sitios de descargas no oficiales: traen programas
  maliciosos.
- `inspect_android_package`, `search_android_classes`, `inspect_android_method`
  y `trace_android_references` necesitan JADX y un JDK completo. REA no los
  instala; instalarlos lo decide la persona.
- Si la app está hecha en Flutter, `identify_flutter_build` solo dice con qué
  se armó: el código no se puede leer.

### La base local de una app

`inspect_sqlite_database` lee tablas, columnas, índices y filas de una base
SQLite que la app guarda en el equipo. Sirve para ver cómo guarda los datos una
app que funciona sin internet.

### El propio Coddvisor

`audit_release_exposure` con la carpeta armada (por ejemplo `web/dist`) dice
qué expone lo que se publica: mapas de fuente con el código, marcas de llaves y
otras pistas. Es la forma más segura de usar REA: el programa es propio.

## Lo que REA no hace

- No ve lo que corre en el servidor del otro: impuestos, contabilidad,
  permisos, numeración. Eso se deduce desde fuera o se estudia en código
  abierto.
- No lee CSS, animaciones ni shaders. Para eso está la skill
  `estudiar-estetica`.
