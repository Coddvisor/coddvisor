# R23 La web sin Zod: el plan

Autor: FA
Fecha: 2026-12-20
Aprobó: pendiente

La especificación está en `especificacion.md`, junto a este archivo. Falta la
aprobación de la fundadora: la línea «Aprobó:» lleva sus iniciales cuando
apruebe, y hasta entonces `pnpm funciones` la marca. Aprobar es subir un commit
que cambia esa línea a «Aprobó: XX, AAAA-MM-DD». Mientras no exista, las dos
revisiones de GitHub que corren `pnpm verificar` («Herramientas, formato, tipos
y pruebas» y «Pruebas: formato, tipos y lo demás») quedan en rojo, y la
solicitud sigue en borrador.

## Lo que se midió

Medido el 20-dic-2026 sobre `main` (7d28fdfb), construyendo la web
(`pnpm construir` en `aplicaciones/talento/`) y sumando los bytes del archivo
de JavaScript, sin comprimir, como lo hace `peso.e2e.ts`.

| Qué | Bytes | KiB |
|---|---|---|
| La web de hoy | 922 782 | 901,2 |
| El techo de hoy (`862 156` de main el 10-dic más 60 KiB) | 923 596 | 902,0 |
| Lo que queda hasta el techo | 814 | 0,8 |
| La web con el cambio de este plan hecho de verdad en una copia de prueba, que se descartó | 524 065 | 511,8 |
| Lo que pesa Zod (la diferencia) | 398 717 | 389,4 (43 % de lo que baja el celular) |
| El techo nuevo, 570 KiB | 583 680 | 570,0 |
| Lo que queda hasta el techo nuevo | 59 615 | 58,2 |
| React, su enrutador y su motor de pantallas, solos | 293 079 | 286,2 |

Las cifras de otros días no valen: 329 (plan de R12, antes de sus pantallas),
356 (R25, #547) y 362 y 895 (la especificación del 17-dic) son otras medidas o
de otros días. Para repetirla, construya la web de la rama y reste.

Dónde entra Zod, comprobado en el código y en la construcción:

- La web no nombra `zod` ni `@hono/zod-openapi`. Entra por
  `@coddvisor/empleo/contratos`, cuyo `publico.ts` reexporta ocho archivos que
  importan `z` de `@hono/zod-openapi` y arman sus esquemas al cargarse
  (`z.object(...).openapi("Aviso")`).
- La web usa de esa entrada nueve valores en cinco archivos: `perfil.tsx`
  (`CELULAR`, `LIMITES_DEL_PERFIL`), `editar-aviso.tsx` (`HORAS_DE_UN_DIA`,
  `horasCabenEnLosDias`, `LIMITES_DE_OPCION`), `conversacion.tsx`
  (`LARGO_DEL_MENSAJE`), `entrevista-del-negocio.tsx` (`HORA_DE_ENTREVISTA` y
  `ModalidadDeEntrevista`, que es un esquema de Zod con una sola comprobación,
  `safeParse`) y `rutas/equipo.tsx` (`CLAVE_DEL_MOTIVO_DE_ENTRADA`). Todo lo
  demás que la web trae de `@coddvisor/empleo` y de `@coddvisor/identidad` es
  `import type`, que no pesa.
- **Lo que la copia de prueba descubrió:** mover los valores no basta. Tres
  archivos de la web (`conversacion.tsx`, `entrevista-del-negocio.tsx` y
  `rutas/equipo.tsx`) escriben `import { type A, type B } from
  "@coddvisor/empleo/contratos"`. Con `verbatimModuleSyntax` esa forma deja
  una importación sin nombres que sigue cargando el archivo con sus esquemas, y
  la construcción siguió pesando 922,87 kB hasta cambiarlas a `import type {
  A, B }`. Por eso la guardia no puede ser una lectura de nombres.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| **La entrada sin Zod:** `valores.ts`, con los ocho valores de hoy, la lista de modalidades (`MODALIDADES_DE_ENTREVISTA`), la lista de motivos de entrada (`MOTIVOS_DE_ENTRADA`) y `esModalidadDeEntrevista`, sin ninguna importación (ni de Zod ni de otro paquete). Se llega como `@coddvisor/empleo/contratos/valores`, igual que `@coddvisor/identidad/contratos/errores` | `modulos/empleo/contratos/valores.ts` y una línea en `exports` de `modulos/empleo/package.json` | RF-TAL-27 |
| **Los esquemas del servidor toman de ahí:** los límites y las listas dejan de vivir dentro de los archivos de Zod; `aviso.ts`, `entrevista.ts`, `equipo.ts`, `mensaje.ts` y `postulacion.ts` los importan de `valores.ts`, y `z.enum` toma las listas. `publico.ts` reexporta `valores.ts`, así que el servidor y sus pruebas siguen importando los mismos nombres de `@coddvisor/empleo/contratos` | `modulos/empleo/contratos/` | RF-TAL-27 |
| **La web importa de la entrada nueva** los nueve valores, y en tres archivos las importaciones de tipos pasan a `import type { … }` | `perfil.tsx`, `rutas/editar-aviso.tsx`, `conversacion.tsx`, `entrevista-del-negocio.tsx`, `rutas/equipo.tsx` en `aplicaciones/talento/src/` | RF-TAL-27 |
| **La modalidad sin Zod:** `esModalidadDeEntrevista(d.get("modalidad"))` en vez de `safeParse`; si falta, marca el campo y manda el foco a él, con el mismo texto | `aplicaciones/talento/src/entrevista-del-negocio.tsx` | RF-TAL-27 |
| **La guardia:** una función construye la web y devuelve los módulos de `zod`, `@hono/zod-openapi` y `@asteasolutions/zod-to-openapi` que entraron, cada uno con el archivo propio que lo importa; una prueba de `vitest` la corre sobre la web real y sobre una web con un esquema importado a propósito | `aplicaciones/talento/herramientas/zod-en-la-web.ts` y `aplicaciones/talento/src/sin-zod.test.ts` | RF-TAL-27 (el tercer caso) |
| **El techo de 570 KiB**, escrito como número, con la fecha y el peso medido, y sin la fórmula «main más margen de R12» | `aplicaciones/talento/pruebas-e2e/peso.e2e.ts` | RF-TAL-27, EX-20 |
| **Los textos que prometen 300 KiB o dicen otra cifra** | Ver la tarea T8 | RF-TAL-27 |

## El orden de unión

Lo decide la fundadora. Esto es lo que se recomienda, y por qué: con 0,8 KiB de
margen, toda solicitud que suma una pantalla rompe `pnpm verificar` por peso, y
la que sube el techo para poder unirse rompe en silencio la regla de RF-TAL-27
(«El techo solo baja»).

| Solicitud | Qué trae | Qué pasa con esta ronda |
|---|---|---|
| Esta (el plan) | Papel | Se une primero: el código espera a que esté en `main` |
| #550 | Solo papel: la decisión 13 de R12, margen de 60 a 100 KiB | Sube el techo en el plan de R12, no en el código. Si se une, RF-TAL-27 tiene que decir que es un puente hasta R23, a la vista. La ronda lo borra al fijar 570 |
| #548 (R12 S5) | Cambia `peso.e2e.ts` a 100 KiB de margen, y pantallas | Escribe las mismas líneas que T7. Quien se una segundo rebasa y deja 570 KiB. Unir #548 antes sube el techo unas semanas, y lo que salga por encima de 570 KiB se paga al unir R23 |
| #552 (R19 S1) | `frases.ts` nuevo dentro de la misma entrada con Zod; `opciones.ts` lo importa como valor | Sus funciones no usan Zod, pero `frases.ts` importa `@coddvisor/textos` (el catálogo) y el tipo `Opcion` de `aviso.ts`, así que no entra en `valores.ts`, que no importa nada: queda como su propia entrada, `@coddvisor/empleo/contratos/frases`. **Si #552 se une antes**, T4 suma `"./contratos/frases"` a `exports` y T6 hace que `opciones.ts` importe de ahí. **Si esta ronda se une antes**, #552 hace esa línea y ese cambio al rebasar, y la guardia le avisa si lo olvida (si `frases.ts` importara un valor de `aviso.ts` o de otro contrato con Zod, la guardia lo marca) |
| #547 (R25, plan) | La carpeta de R25 vive solo en esa solicitud, no en `main` | Dice que va después de esta ronda y que antes de su código se vuelve a medir. No se toca nada suyo |
| #526 (R12 S4a) y #553 (R17 S1) | Pantallas nuevas y la página del CV | No importan los valores de los contratos. Su peso se mide contra el techo que esté vigente al unirse |
| R12 (S4, S5b, S6), R18, R19 resto, R20, R22 y R26 | Pantallas que aún no existen | Se escriben después, con sus valores desde `@coddvisor/empleo/contratos/valores`. Si un esquema vuelve a entrar como valor, la guardia lo marca con el archivo |
| R20 T1 | «Cargar aparte las pantallas del negocio para abrir margen de peso» | Sigue fuera de esta ronda («Partir la web»). Su motivo, «unos 10 KB», cambia al unirse esta: el margen pasa a 58 KiB. R20 decide si la conserva o la deja a R25 |

## Decisiones

1. **Una entrada nueva sin Zod, hermana de la de errores de identidad.**
   - Se decidió: `@coddvisor/empleo/contratos/valores`, un archivo sin
     ninguna importación (una prueba lo comprueba leyéndolo). Todo lo que la
     web necesite de los contratos y importe algo (como las frases de #552,
     que traen `@coddvisor/textos`) va en su propia entrada, nunca dentro de
     esta, para que la garantía «no importa nada» siga valiendo. Los esquemas del servidor y la web leen de ahí, así los
     límites siguen escritos en un solo lugar (la regla de la especificación y
     la decisión 5 de `propuestas/talento.md`). Es el patrón que ya usa la web
     con `@coddvisor/identidad/contratos/errores`.
   - Se descartó: dejar todo en `@coddvisor/empleo/contratos` y confiar en que
     el empaquetador sacuda lo que no se usa. Medido: no lo saca, porque cada
     archivo de contratos arma sus esquemas al cargarse, y una sola
     importación sin nombres alcanza para traerlos todos.
   - Se descartó: marcar `modulos/empleo` con `"sideEffects": false`. No se
     probó: declara puro un módulo que ejecuta `.openapi(...)` al cargarse y
     esconde el defecto de las importaciones en vez de quitarlo.
   - Se descartó: copiar los valores en la web. Dos copias de un límite
     terminan distintas, y la base, el servidor y la pantalla tienen que
     aceptar lo mismo (`perfil-mismos-limites.test.ts` lo revisa hoy).
   - Se descartó: cambiar los contratos a una librería chica. Cambia lo que el
     servidor revisa, y la especificación lo deja fuera.
   - Se descartó: meter `frases.ts` (#552) en `valores.ts` con
     `export * from "./frases.ts"`. Rompe «sin importaciones» y deja la
     entrada dependiendo del catálogo de textos y de `aviso.ts`; la guardia
     seguiría pasando, pero la garantía se volvería «casi sin importaciones».
   - Se rompe si: un valor de la entrada necesita un esquema para existir (un
     límite derivado de `z.string().max(...)`). Los límites van de la entrada
     hacia los esquemas, nunca al revés. O si la web necesita validar algo
     complejo en el teléfono (un formulario nuevo con reglas cruzadas): ahí
     se pide una función en `valores.ts` o se decide otra vez, no se trae Zod.
2. **La modalidad de la entrevista y los motivos de entrada son listas.**
   - Se decidió: `MODALIDADES_DE_ENTREVISTA` y `MOTIVOS_DE_ENTRADA` en
     `valores.ts`; el esquema es `z.enum(lista)` y el tipo sigue saliendo de
     `z.infer`, con el mismo nombre de hoy. La web llama
     `esModalidadDeEntrevista`. `CLAVE_DEL_MOTIVO_DE_ENTRADA` se declara con
     el tipo de la lista, así un motivo nuevo sin texto no compila.
   - Se descartó: una segunda lista escrita en la pantalla. Un caso especial
     de «la web comprueba a su manera» es justo lo que se quiere evitar.
   - Se rompe si: alguien agrega una modalidad al esquema sin pasar por la
     lista. No puede, porque el esquema se arma de la lista.
3. **La guardia mira lo que la web baja de verdad.**
   - Se decidió: una prueba de `vitest` que construye la web con la API de
     Vite (sin escribir archivos) y mira qué módulos entraron. Falla si entra
     `zod`, `@hono/zod-openapi` o `@asteasolutions/zod-to-openapi`, y el
     mensaje nombra el archivo de la web y el contrato que lo trae. Corre
     dentro de `pnpm verificar`, sin navegador. Una segunda prueba construye
     solo una entrada mínima que importa un esquema a propósito (`Aviso`) y
     comprueba que la guardia lo ve y dice el contrato: la guardia de la
     guardia. Construir una web entera cuesta segundos, no décimas: en una
     construcción de esta rama medida el 20-dic-2026 con la máquina cargada
     (carga 141) la primera tardó 26 s y las siguientes 5,3 y 2,0 s, y
     `vitest` da 5 s por prueba si nadie dice otra cosa. Por eso cada una de
     las dos pruebas lleva un tiempo máximo explícito, `TIEMPO_MAXIMO_DE_CONSTRUCCION`
     = 120 s, escrito una vez en `sin-zod.test.ts` (unas cuatro veces lo peor
     visto). Si la máquina va más lenta y se agota, la prueba falla diciendo
     que se agotó el tiempo, no que entró Zod: la salida es subir esa
     constante en una solicitud a la vista, nunca saltarse la guardia.
   - Se descartó: la regla de dependency-cruiser que propuso el mapa del
     20-dic. Se probó en una copia de prueba y no sirve: la configuración
     excluye `node_modules`, así que no ve a Zod; al quitar esa exclusión lo
     ve, pero su regla de alcance cuenta las importaciones de tipos y marca 27
     archivos de la web cuando solo 5 traen un valor. Su filtro `dist` además
     borra del grafo a los paquetes por dentro.
   - Se descartó: buscar el nombre «zod» en las importaciones de la web. La
     web no lo nombra hoy; entra por los contratos.
   - Se descartó: medir solo con `peso.e2e.ts`. Dice cuánto pesa y de qué
     archivo, pero la web es un solo archivo, así que no puede decir por dónde
     entró.
   - Se rompe si: Vite cambia de empaquetador y deja de dar la lista de
     módulos de una construcción. La segunda prueba falla entonces, y falla
     fuerte, en vez de pasar callada.
4. **El orden de unión, como arriba.** Esta ronda antes que las pantallas que
   suman peso, y su plan antes de cualquier código.
   - Se decidió: el plan se une primero y el código de R23, después, antes de
     #548 y #552; la fundadora lo confirma o lo cambia al aprobar.
   - Se descartó: unir #548 con su subida del techo y hacer esta ronda
     después. Anda, pero deja una subida del techo (de 902 a 942 KiB) en la historia y
     obliga a escribir en RF-TAL-27 un puente con fecha de vuelta.
   - Se rompe si: la fundadora prefiere unir #548 y #550 primero. Entonces esta
     ronda baja el techo de 942 a 570 KiB de un golpe, y si R12 usó sus 100 KiB
     la web sin Zod queda en unos 553 KiB: 17 KiB bajo el techo para todo lo
     demás. Lo cuenta la sección de riesgos.
5. **El techo es un número, 570 KiB (583 680 bytes), no «main más un margen».**
   - Se decidió: lo que escribió la fundadora el 17-dic (RF-TAL-27: 570 KiB, y
     los 300 de EX-20 como meta sin fecha). `peso.e2e.ts` lo declara fijo, con
     la fecha de la medición y los 511,8 KiB medidos, y se borran
     `PESO_DE_MAIN` y `MARGEN_DE_R12`, que nadie más importa.
   - Se descartó: un techo más holgado «para no frenar a las rondas». El techo
     existe para frenarlas; si una ronda lo rompe, la solicitud dice si parte la
     web (R25) o la fundadora lo decide con su nombre.
   - Se rompe si: R12, R18, R19, R20, R22, R25 y R26 suman juntas más de 58 KiB
     antes de que R25 parta la web. Entonces la verificación frena esa
     solicitud, y la salida es R25, no subir el techo.

## Pruebas

Primero cada prueba; después el código. Todas nombran RF-TAL-27.

| Capa | Archivo | Casos |
|---|---|---|
| Contrato | `modulos/empleo/pruebas/valores.test.ts` | Los esquemas aceptan y rechazan en los mismos bordes que hoy: perfil 120 y 121 letras, mensaje 1 y 1000 y 1001, horas 168 y 169, días 7 y 8, personas 999 y 1000, horas que no caben en los días, hora 23:59 y 24:00, celular de 6 y 15 cifras. La modalidad acepta `en_local` y `por_llamada` y rechaza otra. `MotivoDeEntrada.options` y `CLAVE_DEL_MOTIVO_DE_ENTRADA` tienen los mismos cuatro motivos. Pasa en T2 sin tocar código de producto |
| La entrada | `modulos/empleo/pruebas/entrada-de-valores.test.ts` | Se escribe en T2 con marca de falla esperada y T4 se la quita. Importa `@coddvisor/empleo/contratos/valores` por el nombre del paquete: falla si falta o está mal escrita la línea de `exports`. Cada nombre que da es el mismo valor que da `@coddvisor/empleo/contratos`: falla si `publico.ts` deja de reexportarlo (el servidor lo notaría hasta compilar). `valores.ts` leído como texto no tiene ninguna importación |
| Pantalla | `aplicaciones/talento/pruebas-e2e/entrevista.e2e.ts` | Sin elegir modalidad, «Invitar» marca el campo, muestra el texto de siempre y no manda nada. Pasa antes y después del cambio |
| Guardia | `aplicaciones/talento/src/sin-zod.test.ts` | La web construida no lleva Zod, y si lo lleva dice el archivo y el contrato por donde entró (con la marca de falla esperada hasta T6). Una entrada mínima con un esquema importado a propósito hace que la guardia lo diga. Cada una con un tiempo máximo de 120 s (decisión 3) |
| Peso | `aplicaciones/talento/pruebas-e2e/peso.e2e.ts` | Las tres páginas pasan con 570 KiB. Más JavaScript que el margen sigue frenando; el caso pasa de 70 a 100 KiB de más para no depender del peso de hoy (511,8 más 70 son 581,8, apenas sobre 570) |
| Lo que no cambia | `aplicaciones/servidor/pruebas/perfil-mismos-limites.test.ts`, `conversacion.test.ts` y el resto | Pasan sin tocarlas: el servidor lee los mismos nombres |

Cada commit deja `pnpm verificar` en verde. La prueba de peso corre en
Chromium: si esta máquina no puede, la solicitud lo dice en «Cómo se comprobó».

## Riesgos

- **Dos solicitudes sobre los mismos archivos.** Ver «El orden de unión».
  `peso.e2e.ts` lo escriben #548 y T7; `publico.ts` y `package.json` de
  empleo, #552 y T4. Quien se une segundo rebasa; son líneas distintas.
- **La guardia es lenta en una máquina cargada.** Construir la web cuesta de 2
  a 26 s medidos, contra los 5 s que `vitest` da por defecto. Se resuelve con
  el tiempo máximo explícito de la decisión 3; si aun así se agota, la
  verificación falla por tiempo y lo dice, sin culpar a Zod.
- **La web deja pasar algo que antes frenaba.** El servidor sigue revisando todo
  lo que recibe con los mismos esquemas, así que lo peor es un campo marcado un
  momento más tarde, nunca un dato malo guardado.
- **Sin internet o con un servicio caído.** Nada cambia: la web no pide nada
  nuevo y los valores van dentro del programa.
- **Una persona sin ayuda.** No cambia ninguna pantalla ni ningún texto. La
  única que cambia por dentro es la de invitar a una entrevista, y su prueba de
  punta a punta pasa antes y después.
- **Una importación de tipos con llaves que vuelve a cargar los contratos.** Lo
  descubrió la copia de prueba. La guardia lo marca con el nombre del archivo.
  Una regla de Biome (`useImportType` con el estilo `separatedType`, que su
  versión de hoy trae) lo evitaría desde el editor; se propone aparte si la
  guardia salta una segunda vez.
- **El peso de las rondas que siguen.** Con R12 usando sus 100 KiB, la web sin
  Zod queda en unos 553 KiB; con su margen de hoy, en unos 512. Es el riesgo que
  vigila el techo, y la salida es R25 (#547).
- **Esta ronda toca pantallas de R12.** Cinco archivos de la web, líneas de
  importación y una comprobación. #526 y #548 no las tocan.

## Qué no cambia

- Lo que el servidor revisa: los esquemas son los mismos, solo cambia dónde
  viven sus límites. Zod se queda en el servidor y en las pruebas.
- Ninguna tabla, ninguna migración, ninguna ruta de la API ni el catálogo de
  textos.
- `@coddvisor/identidad`: la web solo trae tipos de ahí, que no pesan. Si
  alguna vez trae un valor, la guardia lo dice.
- Partir la web por páginas: es R25 (#547) y la tarea T1 de R20.
- Lo que ve cada persona.

## Skills y revisores

- Skills: `pantalla` (las importaciones y la modalidad), `modulo` (la entrada
  nueva de `empleo` y sus fronteras), `ruta-de-api` (los contratos que lee el
  servidor) y `textos` (no hay texto nuevo; se confirma).
- Revisores: `revisor-reglas-del-proyecto` y `revisor-de-pantallas` para la
  pantalla de invitar a una entrevista.
- Pide `/revision-adversaria`: la guardia es una prueba que nadie ha puesto a
  prueba, y si deja pasar Zod nadie se entera hasta que el celular lo lee.
- La medición se repite en la solicitud de código, con los bytes antes y
  después.
