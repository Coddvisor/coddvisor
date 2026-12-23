# R36 Cinco pantallas de primer nivel: el plan

Autor: FA
Fecha: 2026-12-22
Aprobó: FA, 2026-12-22

El qué está en `especificacion.md`. El dibujo es el lienzo «Talento: antes y
después» (https://claude.ai/artifact/MYy8RgiFSAMxmZ8wPA87cc); su fuente entra
a la maqueta en T3.

## Lo que se construye

No hay módulos, tablas, rutas del servidor ni ajustes nuevos. Cada pieza
extiende una del catálogo: ninguna pantalla dibuja la suya.

| Qué | Dónde | Cubre |
|---|---|---|
| El ancho común, el separador de la franja y el ancho del campo del RUC, como medidas con nombre | `paquetes/tokens/fuente/medidas.json` y lo generado | EX-17 |
| El botón discreto: `intent="discreto"` de `Boton` y `BotonEnlace`. «Volver» del encabezado y el libro del pie lo usan | `paquetes/ui-recetas/recetas.ts`, `paquetes/ui-web/src/Boton.tsx` | EX-18, EX-08 |
| La portada cobalto: baja, alta, con persona, con la franja al pie. `Marco` suelta su franja cuando hay portada | `paquetes/ui-web/src/Encabezado.tsx`, `Marco.tsx`, recetas `encabezado` y `marco` | RF-TAL-19, EX-08, EX-17 |
| El sueldo: `Cifra` con la moneda y los céntimos chicos, en tres tamaños | `paquetes/ui-web/src/Texto.tsx`, `aplicaciones/talento/src/opciones.ts` | EX-08 |
| La fila de acceso (ícono, título, flecha) | `paquetes/ui-web/src/ListaDeFilas.tsx` | EX-08, EX-18 |
| La tarjeta de trabajo: una cifra por opción y su pie | `paquetes/ui-web/src/TarjetaDeCifra.tsx`, `aplicaciones/talento/src/piezas/tarjeta-de-aviso.tsx` | EX-08 |
| La tabla que pasa a filas según el ancho de su caja, y la fila con enlace | `paquetes/ui-web/src/Tabla.tsx`, receta `tabla` | EX-08, EX-18 |
| El estado sin fondo, los sellos y la condición (ícono y texto) | `paquetes/ui-web/src/Estados.tsx` (`Pastilla`) | EX-18 |
| El ancho `comun` y la portada puesta por la página | `aplicaciones/talento/src/menu.ts`, `rutas/raiz.tsx` | EX-26, RF-TAL-19 |
| Mi cuenta: sale de esta ronda y conserva su diseño (FA, 2026-12-23, R39) | Nada | EX-10, EX-18 |
| Inicio | `rutas/inicio.tsx` | EX-08, EX-10 |
| Ficha del trabajo | `piezas/aviso.tsx`, `rutas/trabajos.tsx` | EX-08, EX-10 |
| Quienes postulan (solo la lista) | `rutas/postulaciones.tsx` | EX-08, EX-18 |
| Registre su negocio | `rutas/abrir-negocio.tsx` | EX-08 |
| Los textos nuevos y cambiados | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-19 |
| Las reglas: EX-18 (el botón discreto), EX-29 (las filas de Quienes postulan en el teléfono), la guía de marca (la franja sobre cobalto) y las skills `design-taste-frontend` y `sistema-de-diseno` | `arquitectura/bases/04-experiencia.md`, `.claude/skills/` | EX-18 |
| La maqueta: las piezas y las cinco pantallas | `prototipos/talento-rediseno/` | EX-08, EX-17 |

## Decisiones

1. **La portada la arma cada página, no la ruta.**
   - Se decidió: cada pantalla pone su encabezado de portada con sus datos (el
     nombre de la persona, el puesto, el negocio), y la raíz deja de
     envolverla.
   - Se descartó: seguir con textos fijos en los datos de la ruta, que no
     pueden decir «Ana Flores Rojas».
   - Se rompe si: una ruta olvida su portada. La frena `menu.test.ts`.
2. **Un ancho común de 64rem solo en las cinco pantallas; la cabecera sigue
   el ancho de su ruta.**
   - Se descartó: pasar todo Talento a ese ancho ahora, porque rompe las
     listas con detalle de R12.
   - Se rompe si: molesta que, desde 1240 px, el logotipo se corra al pasar a
     una pantalla que todavía no se vistió. Se corrige al vestir las demás.
3. **El discreto es una forma de `Boton`, no un componente.**
   - Se descartó: un `BotonDiscreto` aparte, que serían dos botones.
   - Se rompe si: alguien lo usa sin ícono. La prueba de componentes lo exige.
4. **La tabla pasa a filas por el ancho de su caja, no de la pantalla.**
   - Así se vuelve filas sola cuando R12 (T71) la ponga junto a la ficha.
   - Se descartó: pintar la tabla y la lista a la vez, porque el lector de
     pantalla oiría dos listas.
   - Se rompe si: Safari pierde los papeles de tabla al cambiar cómo se
     pinta. Se escriben a mano y se prueba en Safari (T18).
5. **Postular y Reportar no cambian por dentro.**
   - Se decidió: el botón se llama «Postular» y abre el formulario de hoy. El
     panel lateral y el diálogo son de R12 (T42 y T55).
   - Se descartó: el diálogo del lienzo, con un segundo botón ámbar.
   - Se rompe si: el formulario no cabe junto al panel de pago con 20
     opciones. Lo mide `datos-al-limite.e2e.ts`.
6. **El sueldo es `Cifra` con partes que da el formateador del país.**
   - Se descartó: partir con una expresión el texto ya formateado.
   - Se rompe si: un país escribe la moneda después de la cifra y la pieza la
     supone delante.
7. **El Inicio deja «el aviso al lado» de R12.**
   - Se decidió (FA, 2026-12-22): tarjetas en dos columnas, y cada una abre
     la página del aviso. `?aviso=` lleva siempre a la página.
   - Se descartó: conservar la lista y el aviso lado a lado, que no caben en
     el ancho común.
   - Se rompe si: al reescribir se pierde un caso de privacidad de
     `aviso-al-lado.e2e.ts` (RF-TAL-07 y 17). Se reescriben uno por uno, con
     el mismo número de casos, y lo mira el revisor de privacidad.
8. **La portada del Inicio le habla al negocio, como el lienzo.**
   - Se descartó: dejarla para quien busca trabajo y esperar a «Para
     negocios».
   - Se rompe si: T44 de R12 se hace sin mudar los tres pasos. T44 lo anota.
9. **Mi cuenta con negocio usa la misma caja**, con los datos del negocio y
   «Mis avisos» como botón ámbar. El lienzo solo dibuja la cuenta sin negocio.

## Pruebas

| Código o pantalla | Prueba |
|---|---|
| EX-17 | `paquetes/tokens/pruebas/marca.test.ts`, `herramientas/pantallas-sin-estilos.test.ts` |
| EX-18, EX-08 (piezas) | `paquetes/ui-web/pruebas/componentes.test.tsx`; `pruebas-navegador/encabezado.e2e.ts`, `tabla.e2e.ts`, `piezas-del-aviso.e2e.ts`, `marco.e2e.ts` |
| EX-10, EX-18 (las cinco pantallas) | Nueva, `aplicaciones/talento/pruebas-e2e/cinco-pantallas.e2e.ts`: un solo ámbar, ningún enlace suelto, ningún botón a todo el ancho a 1440, sin desborde de 320 a 1440, la letra al doble, y accesibilidad en claro y oscuro |
| RF-TAL-19, EX-26 | `marco-en-todas-las-rutas.e2e.ts`, `marco.e2e.ts`, `recorrido.e2e.ts` |
| La maqueta | `sistema/herramientas/maqueta-y-requerimientos.test.mjs` |
| Mi cuenta (RF-TAL-16) | `cuenta.e2e.ts`; salir, en `recorrido.e2e.ts` y `volver-a-entrar.e2e.ts`; olvidar, en `postular.e2e.ts` (corregido el 23-dic-2026: decía solo los dos de salir) |
| Inicio y Ficha (RF-TAL-07, 08 y 17) | `avisos.e2e.ts`, `aviso-al-lado.e2e.ts` reescrita, `postular.e2e.ts`, `reportar.e2e.ts`, `datos-al-limite.e2e.ts` |
| Quienes postulan (RF-TAL-10 y 21) | `entrevista.e2e.ts`, `recorrido.e2e.ts`, `ver-mas.e2e.ts` |
| Registre su negocio (RF-TAL-02) | `recorrido.e2e.ts`, `base-lenta.e2e.ts` |

Pruebas de hoy que cambian porque miden el armado viejo. Ninguna se borra ni
pierde casos:

- `componentes.test.tsx` exige «Volver» subrayado.
- `maqueta-y-requerimientos.test.mjs` exige subrayar todo enlace suelto.
- `avisos.e2e.ts` exige la lista y el aviso lado a lado, «Quiero postular» y
  un bloque con ícono por cosa.
- `aviso-al-lado.e2e.ts` (11 casos) y `contador-aviso-al-lado.test.ts`.
- `postular.e2e.ts` nombra el botón.
- `tarjeta-de-aviso.test.tsx` y `marco.e2e.ts` (el alto de la franja).

## Riesgos

- **Dos personas sobre lo mismo.** La solicitud #654 (R12, T64 a T68) cambia
  la tarjeta del aviso y la barra de acción: S4 sale después de ella y
  conserva lo suyo. R12 T69 a T72 y T80 reescriben la lista de
  `postulaciones.tsx`: R36 toca solo la lista y deja el enlace a la ficha.
  R20 T7 cambia el campo Distrito del registro, que la vista previa lee: la
  que llegue segunda se rehace encima. R31 pone filtros sobre la lista del
  Inicio: caben arriba de las tarjetas.
- **Sin internet.** Lo escrito en el registro sigue ahí; la vista previa no
  pide nada al servidor.
- **Una persona sin ayuda.** A 360 px, la barra fija de «Postular» y la de
  abajo suman unos 137 px. Se mide que el contenido se lea entre las dos.
- **El peso.** `peso.e2e.ts` tiene su techo (RF-TAL-27). Cada pieza extiende
  una existente para no sumar.
- **Para crecer.** Ninguna consulta nueva. Un segundo país cambia textos y el
  formato del sueldo, que ya sale del país.

## Qué no cambia

Los módulos, la base, el servidor, los contratos y las reglas de RF-TAL. Las
demás pantallas, salvo lo que hereden de «Volver» y del pie. El formulario de
postular, el de reportar y la ficha de una postulación. El negocio no
personaliza nada nuevo: el ancho, la portada y la franja no son ajustes. Lo
que le falta a R12 sigue siendo de R12.

## Skills y revisores

`sistema-de-diseno`, `design-taste-frontend`, `pantalla` y `textos` en cada
solicitud. `revisor-de-pantallas` de S2 a S5. `revisor-privacidad` en S4 y
S5. `/revision-adversaria` en S4, que reescribe pruebas de privacidad.
`revisor-reglas-del-proyecto` y el verificador en T18.
