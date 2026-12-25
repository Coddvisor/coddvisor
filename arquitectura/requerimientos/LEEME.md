# Los requerimientos

Lo que el sistema debe hacer (requerimientos funcionales, RF) y cómo debe
comportarse siempre (requerimientos no funcionales, RNF), con la ola en que
entra cada uno. Hoy están completos los de las olas 0, 5, 1 y 6, en ese orden.
Los de las olas 2 a 4 se pasan aquí al empezar cada una, y los de la ola 7,
Talento en el teléfono, ronda por ronda. El orden de las olas está en
`../bases/07-primer-alcance.md`. (Cambio del 15-dic-2026, propuesto con R16 y
aprobado por la fundadora, como confirmó DR el 23-dic-2026: nace la ola 7.
Cambio del 10-dic-2026: la ola 6 sale de la ola 1. Cambio del 6-dic-2026:
antes, solo las olas 0 y 1 estaban completas, y no había ola 5.)

## Esta carpeta manda

Para las olas que ya tiene, esta carpeta manda sobre el documento
«Requerimientos de Coddvisor». Si los dos dicen distinto, vale lo de aquí, y se
corrige el documento.

El documento es privado y se queda con lo que no va en un repositorio público:
los precios de los planes, los nombres de las tiendas, el reparto del equipo y
los datos comerciales. Por eso aquí no hay nombres de personas: los casos
hablan del dueño, el encargado, el vendedor, el cajero y el cliente.

## Cómo se cambia un requerimiento

1. **En una solicitud de revisión**, como cualquier cambio. Se edita su bloque
   en el archivo de su módulo, y en la misma solicitud cambian sus pruebas.
2. **Con nota.** Si cambia lo que pide, su regla termina con «(Cambio del
   <fecha>: antes, …)», como en las bases.
3. **Su código no cambia** y no se vuelve a usar. Si el requerimiento se
   descarta, su bloque sale de aquí en esa solicitud, y el documento lo guarda
   como descartado.
4. **Después de unir**, quien hizo el cambio corrige el documento.

Lo aprueba un administrador del repositorio, como toda solicitud
(`../bases/06-antes-de-unir.md`). **Agregar un requerimiento a una ola abierta
lo aprueba un administrador, y eso recalcula la estimación de esa ola** en
`../bases/07-primer-alcance.md`, con el día del cálculo. Lo mismo vale para
pasar uno de una ola a otra.

## Cómo se lee

Hay un archivo por módulo: `RF-NEG.md` (negocio, personas y acceso),
`RF-VEN.md` (vender y cobrar), `RNF-SEG.md` (seguridad), y así. Los
funcionales de Talento no están aquí: viven en `../talento/RF-TAL.md`, con lo
demás de Talento (`../talento/CLAUDE.md`). Sus no funcionales sí: van en el
archivo de su categoría, como todo no funcional, y su nombre dice que son de
Talento (RNF-SEG-07). Una prueba de `aplicaciones/talento/` o
`modulos/empleo/` igual nombra un RF-TAL, además del no funcional que cumpla.
(Cambio del 11-dic-2026: antes no había no funcionales solo de Talento.) El informe los lee igual, con las mismas
olas y las mismas constancias. Cada requerimiento empieza con su código y su
nombre, y dice cuatro cosas:

```markdown
## RF-VEN-03 Descuento hasta el tope del rol

Ola: 1

**La regla.** Lo que pide, en palabras de una tienda.

**De fábrica.** Lo que hace el sistema si nadie toca nada, y quién lo cambia.

**Casos que cubre su prueba:**

- Dado …, cuando …, entonces …
```

- **El código** tiene la forma RF-módulo-número o RNF-categoría-número, con
  tres letras mayúsculas y dos cifras: RF-VEN-03, RNF-SEG-01. Es el mismo del
  documento.
- **La ola** es un entero mayor o igual que 0. El número nombra la ola; el
  orden lo dan `olas.json` y `../bases/07-primer-alcance.md`. Un requerimiento
  que se reparte entre varias olas las nombra todas («Ola: 0 y 1», «Ola: 1, 2
  y 3»), y su regla dice qué parte va en cada una. (Cambio del 6-dic-2026:
  antes, un número del 0 al 4.)
- **Ningún requerimiento se reparte entre la ola 5 y otra.** La línea «Ola:»
  ordena los números de menor a mayor, y «1 y 5» se leería al revés del orden
  real, en el que la ola 5 va antes que la 1. Lo de Talento que usa una pieza
  de la ola 0 lo dice en su regla, y esa pieza se cumple en la ola 0.
- **La ola 6 se reparte solo con la 0 o la 1.** Va después de la 1 y antes de
  la 2, y «2 y 6» se leería al revés del orden real. «Ola: 1 y 6» sí va.
  (Cambio del 10-dic-2026.)
- **De fábrica.** Lo que el dueño cambia está en el panel de reglas de la
  tienda (`RF-REG.md`), con su valor de fábrica. «Nada» quiere decir que
  ninguna tienda lo cambia: se cambia cambiando el requerimiento.
- **Los casos** siguen la forma Dado, cuando, entonces, con un ejemplo de
  tienda. Cada caso se vuelve una prueba automática (RNF-PRO-08).
- **Lo que ninguna prueba automática comprueba** (un trámite ante la
  autoridad, un ensayo, la configuración de GitHub) cambia su tercera parte:
  en vez de «Casos que cubre su prueba», dice «**Qué acredita su
  constancia:**». Se cumple con una constancia, no con una prueba (abajo, «La
  constancia»). Hoy son siete: RNF-PRI-02, RNF-PRI-04, RNF-PRO-01, RNF-PRO-03,
  RNF-PRO-04, RNF-USA-02 y RF-CST-09. Pasar un requerimiento a constancia es cambiarlo:
  lo aprueba un administrador, y solo vale si de verdad no hay prueba que lo
  compruebe.

**La ola de un no funcional.** El documento no le da ola. Aquí rige desde la
primera ola en que se puede comprobar como dice su caso: la venta en 10
segundos, desde la ola 1, que es cuando hay venta; que un negocio no vea datos
de otro, desde la ola 0. Quien aprueba puede moverla como cualquier cambio.

## El informe por ola

Cada prueba nombra el código del requerimiento que cumple, en su nombre o en el
de su grupo (`describe`):

```ts
it("RF-VEN-01: la venta, el stock y la caja se guardan juntos o no se guarda nada", () => {
  // …
});
```

`pnpm verificar` muestra, al final y para cada ola, cuántos requerimientos
tienen una prueba que corrió y pasó, cuántos de los que piden constancia la
tienen, y cuáles faltan. Lo arma
`herramientas/requerimientos.mjs` con lo que dejaron en el `.resultados/` de
cada carpeta los cuatro que escriben resultados: Vitest
(`herramientas/pruebas-corridas.ts`), Playwright
(`herramientas/reporter-playwright.ts`), jest-expo, las pruebas de la app
(`herramientas/reporter-jest.ts`), y Maestro, los flujos de la app
(`herramientas/flujos-corridos.ts`).

- **Solo cuenta una prueba que corrió y pasó** en esa misma verificación, o
  con exactamente el mismo código en una verificación anterior cuyo resultado
  devuelve la memoria de Turbo; un flujo de la app, en el trabajo «App en
  Android» de la misma corrida de GitHub, o en una de `main` con la misma
  huella (ver «Solo valen los resultados de esta verificación», abajo). No
  cuenta una comentada, saltada (`skip`, `skipIf`, `runIf`, `ctx.skip()`),
  pendiente (`todo`), que falló, que se espera que falle (`fails`), ni una que
  está en un archivo o una carpeta que Vitest no corre.
- **No frena** mientras la ola esté pendiente o abierta: solo informa.
- **Frena** cuando un requerimiento está mal escrito o no tiene ola, o su ola
  no existe; cuando el nombre de una prueba o una constancia trae un código
  mal escrito (RF-VEN-1, rf-ven-01, RF_VEN_01, con un guion o una letra
  copiados de otro lado) o uno que no está en esta carpeta; cuando hay una
  constancia de un requerimiento que se comprueba con una prueba; y cuando una
  ola cerrada tiene un requerimiento sin su prueba o sin su constancia.
  También frena con una prueba que nombra un requerimiento que se comprueba
  con constancia, y con una ola abierta o cerrada que no tiene aquí ningún
  requerimiento que empiece en ella. Y frena, aunque su ola esté abierta, con
  una prueba de `aplicaciones/talento/` o `modulos/empleo/` que no nombra un
  RF-TAL: lo pide el principio 1 de la constitución de Talento, al inicio de
  `../talento/RF-TAL.md`.
- **Abrir una ola** es cambiar su estado a «abierta» en `olas.json`, y pide
  que sus requerimientos estén aquí («requerimientos»: «completos»).
  **Cerrarla** es cambiarlo a «cerrada». Las dos cosas van en una solicitud de
  revisión. Si le falta una prueba o una constancia, la verificación no pasa y
  la ola no se puede cerrar.
- **Solo valen los resultados de esta verificación.** `pnpm verificar` vacía
  el `.resultados/` de la raíz y el de cada paquete antes de correr las
  pruebas. Al final, el informe espera un archivo de la raíz y uno por cada
  paquete con la tarea «pruebas» o «e2e» (`pnpm-workspace.yaml`). Si falta
  uno, o si hay uno que ninguna corrida dejó (escrito a mano o de otra vez),
  frena. Si una prueba escribe el archivo mientras corre, Vitest lo borra y
  la corrida falla. Hay dos excepciones. La primera es la memoria de Turbo (`turbo.json`):
  si un paquete tiene exactamente el mismo código, los mismos paquetes de los
  que depende y los mismos archivos compartidos (`globalDependencies`) que en
  una corrida que pasó, Turbo no vuelve a correr sus pruebas y devuelve el
  archivo que dejaron entonces. En GitHub, una solicitud usa la memoria de la
  corrida de `main` más nueva, y `main` también, al
  unir. Lo que la memoria no ve (la fecha de hoy, otra versión de PostgreSQL en
  Docker) lo comprueba la corrida diaria de `main`, que corre todo de nuevo: una
  memoria no sirve más de 26 horas desde la última vez que se corrió todo.
  (Cambio del 23-dic-2026: antes, `main` corría todo en cada unión.) Las pruebas de
  `paquetes/textos` corren siempre, sin memoria: leen todo el repositorio. En su computadora, `TURBO_FORCE=true pnpm
  verificar` corre todo sin memoria. (Cambio del 8-dic-2026: antes, todo
  corría en cada verificación.)
  La segunda son los flujos de la app: no corren en `pnpm verificar`,
  porque piden un emulador, sino en el trabajo «App en Android» de GitHub, de
  la misma corrida. La verificación de GitHub baja sus resultados (un
  `<carpeta>-flujos.json` por cada paquete con la tarea «flujos») a la carpeta
  que dice la variable `RESULTADOS_DE_FLUJOS`, fuera de los `.resultados/` que
  vacía, y solo entonces el informe los espera: si falta uno, frena. La
  variable solo vale en GitHub Actions: fuera de ahí, frena. Esos
  resultados vienen de esa corrida, o de una corrida de `main` con la misma
  huella de la tarea «flujos» cuando la app y lo que usa no cambiaron. Sin la
  variable (en su computadora, o si GitHub no los corrió), el informe no los
  espera y lo dice, y un archivo de flujos que aparezca igual frena: nadie los
  escribe a mano. Si el emulador de GitHub falla seguido sin que cambie el
  código, un administrador del repositorio pone la pausa en
  `herramientas/flujos-en-pausa.json`, con su fecha y su motivo, por una
  solicitud. Se lee de `main`, como el candado: una solicitud no se pausa a sí
  misma. En GitHub, la verificación usa la pausa que vio el trabajo
  «App en Android» de la misma corrida (`PAUSA_DE_FLUJOS`), no la de `main` de
  ese momento, que pudo cambiar entretanto. Con la pausa, los flujos no corren ni se esperan, el informe dice
  desde cuándo y por qué, y los requerimientos que solo prueban los flujos no
  cuentan. (Cambio del 12-dic-2026, «La app arranca».)

Un nombre de prueba no lleva «RF» o «RNF» seguido de una o dos palabras y un
número si no es un código («RF de venta 2»): el informe lo toma por un código
mal escrito. «RFC 3339» y otras normas de internet sí se pueden nombrar.

Lo que el informe no sabe:

- **Si la prueba cubre todos los casos** del requerimiento. Basta una prueba
  con su código para que cuente. Que cubra todos lo revisa una persona en la
  solicitud, con la pregunta «Requerimientos» de
  `arquitectura/bases/06-antes-de-unir.md` (RNF-PRO-08). El mismo RNF-PRO-08 es un ejemplo: la raíz prueba
  el informe, y la lista de comprobación de cada solicitud la prueba
  `sistema/herramientas/plantilla-de-solicitud.test.mjs`, que el informe no
  cuenta. Cuando el monorepo nuevo reemplace a `sistema/`, esa prueba pasa a
  la raíz.
- **Qué parte de un requerimiento de varias olas cubre una prueba.** Una
  prueba con su código cuenta para todas sus olas.
- **Las pruebas que no corren con Vitest.** Hoy todas corren con el Vitest de
  la raíz. Cuando un paquete tenga su tarea «pruebas», el informe espera su
  archivo: su configuración de Vitest registra
  `herramientas/pruebas-corridas.ts`, que lo deja en el `.resultados/` de su
  carpeta, y `turbo.json` lo guarda en las «outputs» de esa tarea, para que no
  se pierda cuando Turbo la salta. Playwright (la web)
  deja los suyos desde el 6-dic-2026 con `herramientas/reporter-playwright.ts`:
  un paquete con la tarea «e2e» deja `<carpeta>-e2e.json`, y el informe lo
  espera igual. La app deja los de jest-expo con `herramientas/reporter-jest.ts`
  (`<carpeta>.json`, como Vitest) y los de Maestro con
  `herramientas/flujos-corridos.ts` (`<carpeta>-flujos.json`), desde el
  12-dic-2026.
- **Una prueba hecha para engañarlo.** El código de una prueba corre con los
  mismos permisos que el informe: puede, por ejemplo, dejar un proceso que
  escriba en `.resultados/` cuando Vitest ya terminó. Eso no lo frena ninguna
  regla. Lo ve quien revisa la solicitud: nada fuera de los cuatro que escriben
  resultados escribe en `.resultados/` ni en `RESULTADOS_DE_FLUJOS`.

## La constancia

Algunos requerimientos piden algo que ninguna prueba automática puede ver:
que el aviso de privacidad esté publicado, que un procedimiento se haya
ensayado o que la rama principal esté protegida. Se cumplen con una
constancia: una fila de `constancias.json` que dice qué se constató, cuándo y
dónde lo puede ver quien aprueba.

```json
{
  "requerimiento": "RNF-PRO-03",
  "fecha": "2026-12-04",
  "acredita": "La rama principal pide la aprobación de un administrador y la verificación obligatoria.",
  "donde": "La protección de la rama principal, en la configuración del repositorio en GitHub."
}
```

- **La aprueba un administrador.** Una constancia entra por una solicitud de
  revisión, como todo cambio. Antes de aprobarla, el administrador ve lo que
  acredita donde dice. Si no lo puede ver, no la aprueba.
- **Sin nombres ni datos privados.** El repositorio es público. Si lo que se
  constata vive en el documento privado (quién responde por los datos
  personales, por ejemplo), la constancia dice en qué parte del documento está,
  no lo que dice.
- **Una por requerimiento**, y solo de un requerimiento cuya tercera parte es
  «Qué acredita su constancia». Para los demás, una constancia no reemplaza la
  prueba, y para estos, una prueba no reemplaza la constancia: las dos cosas
  son una falta.
- **Con la fecha en que se constató**, AAAA-MM-DD. Un día que todavía no
  llegó es una falta: la constancia se escribe después de ver lo que acredita.
- **Vale para todas las olas del requerimiento**, como una prueba. Si lo que
  acredita deja de ser cierto (se quitó la protección de la rama), se quita
  la constancia en una solicitud.

## Los archivos de esta carpeta

| Archivo | Qué es |
|---|---|
| `LEEME.md` | Esta página |
| `olas.json` | El estado de cada ola (pendiente, abierta o cerrada) y si sus requerimientos ya están aquí |
| `constancias.json` | Las constancias de los requerimientos que ninguna prueba automática comprueba |
| `RF-*.md` | Los requerimientos funcionales, uno por módulo |
| `RNF-*.md` | Los no funcionales, uno por categoría |

Otro archivo aquí hace fallar la verificación: así un requerimiento no queda
escrito donde el informe no lo lee. Por lo mismo, el archivo de un módulo:

- empieza con su título («# RF-VEN Vender y cobrar»), y todo otro título es el
  de un requerimiento («## RF-VEN-01 Su nombre», al empezar la línea). El
  título del módulo cumple lo mismo que las demás líneas;
- antes del primer requerimiento no lleva una ola ni una parte («La regla»,
  «De fábrica», «Casos que cubre su prueba», «Qué acredita su constancia»):
  serían de un requerimiento sin título;
- escribe cada parte tal cual, en una sola línea y al empezarla, sin sangría,
  guion ni «>» delante, y con un espacio después: `**La regla.**`,
  `**De fábrica.**`, `**Casos que cubre su prueba:**` o
  `**Qué acredita su constancia:**`. Pegada a una letra, GitHub no la muestra
  en negrita: muestra los asteriscos;
- usa solo el Markdown que necesita: títulos, párrafos, listas con «-» o
  «1.», tablas, citas y código dentro de una línea (`LEEME.md`). Lo demás
  puede esconder un texto o mostrarlo distinto de como lo lee el informe, y
  buscar cada forma de hacerlo no termina nunca (un enlace vacío delante de
  una parte no se ve, y GitHub la muestra igual). Por eso no van:
  - la negrita ni la cursiva fuera de las partes: un `*` en otro lugar es una
    falta. Un asterisco de nota o de multiplicar se escribe «(1)» o «por»;
  - una parte o la ola en la celda de una tabla: GitHub muestra la cabecera de
    una tabla en negrita, como una parte;
  - `_`, corchetes ni `\`, que arman negritas, enlaces, imágenes, notas al pie y
    escapes (`Ola\:` se ve «Ola:»), ni entidades de HTML (`&amp;`). Un «&»
    suelto sí va;
  - bloques de código, comentarios, `<?`, `<!` ni un «<» pegado a una letra
    (`<div`, `<S/ 700`), que es o puede ser una etiqueta de HTML. Se escribe
    «< S/ 700», con un espacio, o «menos de». «<5» sí va;
- usa solo los caracteres de siempre: el ASCII que se ve, las letras del
  castellano y del portugués y unos pocos signos (« », “ ”, –, —, …, °, €, ×,
  →, ≥, ≤, ½, ², ³, ±). Cualquier otro puede verse como uno de estos y leerse
  distinto, o no verse. La lista está en `PERMITIDOS`, en
  `herramientas/requerimientos.ts`. El espacio de no cortar, que suele llegar
  al copiar de un documento, se cambia por el espacio común, y el tabulador,
  por espacios;
- no lleva títulos dentro de una lista, una cita o con sangría, ni con «---»
  o «===» debajo: GitHub los muestra como títulos;
- dice una sola vez la ola y cada parte de cada requerimiento: una de más
  delata otro requerimiento escondido dentro, aunque esté escrita de otra
  forma (`OLA: 1`). La tercera es una de dos: los casos de su prueba o lo que
  acredita su constancia, nunca las dos. Cada parte dice algo, en su línea o
  debajo;
- la ola y cada parte empiezan su propio párrafo, con una línea en blanco
  antes: pegadas a la línea de arriba podrían quedar dentro de algo que
  GitHub no muestra.

Lo que estas reglas no ven: un requerimiento escrito como texto común dentro
de otro, sin título, sin negrita y sin una ola. Eso lo ve quien revisa la
solicitud.
