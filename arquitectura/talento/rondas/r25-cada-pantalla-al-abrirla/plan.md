# R25 Cada pantalla, al abrirla: el plan

Autor: FE
Fecha: 2026-12-17
Aprobó: FE, 2026-12-17

La especificación está en `especificacion.md`, junto a este archivo.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| Cada ruta con cuenta se parte en dos: lo que el enrutador necesita antes de abrirla (camino, búsqueda, datos que carga y `staticData`) se queda en la base; la pantalla pasa a un archivo propio que se baja al abrirla, con `createLazyRoute` y `.lazy()` de TanStack Router | `aplicaciones/talento/src/rutas/*.tsx` y un `*.pantalla.tsx` por ruta con cuenta | RF-TAL-27, EX-20 |
| Las rutas que se abren sin cuenta (`/`, `/trabajos/$id`, `/entrar`) siguen enteras en la base | `rutas/inicio.tsx`, `rutas/trabajos.tsx`, `rutas/entrar.tsx` | RF-TAL-27 |
| La lista de las rutas sin cuenta, en un solo lugar, que leen el enrutador, su vigilancia y la prueba de peso | `src/menu.ts` (`RUTAS_SIN_CUENTA`) | RF-TAL-27 |
| Bajar la pantalla al tocar o pasar por su enlace, antes del clic | `src/enrutador.ts` (`defaultPreload: "intent"`) | EX-20 |
| El error de una pantalla que no bajó: lo reconoce, lo dice dentro del Marco y ofrece intentar otra vez | `src/estados.tsx` (`ErrorDeLaPagina`) y su texto en `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-19 |
| La vigilancia: toda ruta que no está en la lista de las sin cuenta tiene su pantalla aparte | `src/menu.test.ts` | RF-TAL-27 |
| La medida de la base y de cada pantalla, en la solicitud | `pnpm --dir aplicaciones/talento construir` y el mapa de fuentes | RF-TAL-27 |

## Decisiones

- **Lo que se abre sin cuenta se queda en la primera bajada.**
  - Se decidió: `/`, `/trabajos/$id` y `/entrar` siguen en la base. Son las
    que abre quien llega de un enlace, y pesan unos 8 KiB entre las tres.
  - Se descartó: partir también esas. La primera visita pediría dos archivos
    uno detrás del otro; en una red lenta eso espera más de lo que ahorran 8
    KiB.
  - Se rompe si: una de ellas crece mucho. Entonces se parte también, y la
    lista lo dice.
- **Se difiere la pantalla, no la ruta.**
  - Se decidió: el camino, la búsqueda, lo que carga y `staticData` se quedan
    en la base. El menú y `menu.test.ts` los leen antes de abrir nada, y los
    datos y la pantalla bajan a la vez.
  - Se descartó: diferir la ruta entera. El menú no sabría su lado ni su
    pestaña hasta bajarla, y los datos esperarían a la pantalla.
  - Se rompe si: lo que carga una ruta arrastra mucho código propio. La
    medida de la solicitud lo muestra, ruta por ruta.
- **Intentar otra vez vuelve a pedir la pantalla. Si falla con señal, recarga
  la página en la misma dirección.**
  - Se decidió: el primer intento vuelve a pedir la pantalla sin recargar.
    Funciona si se cortó la señal. Si falla de nuevo y el navegador dice que
    hay red, la pantalla vieja ya no existe porque se publicó una versión
    nueva: se recarga en la misma dirección y llega la nueva.
  - Se descartó: recargar siempre. Sin señal, el navegador mostraría su propia
    página de error, sin el Marco: una página en blanco para quien no sabe qué
    pasó.
  - Se rompe si: el navegador cree que hay red y no la hay (una red de hotel
    que pide registrarse). La recarga muestra esa página, que dice qué hacer.
- **Se baja al tocar o pasar por el enlace.**
  - Se decidió: `defaultPreload: "intent"`. Al tocar el enlace en el celular,
    o al pasar por él en la computadora, la pantalla ya está bajando.
  - Se descartó: no adelantar nada. Cada pantalla esperaría su bajada después
    del toque, en la red lenta.
  - Se rompe si: alguien pasa el puntero por muchos enlaces sin abrirlos. Baja
    pantallas que no abre, de pocos KiB cada una.

## Pruebas

- De punta a punta, `aplicaciones/talento/pruebas-e2e/pantalla-al-abrirla.e2e.ts`:
  - abrir `/` no baja ninguna pantalla con cuenta (RF-TAL-27);
  - con la pantalla bloqueada, se ve el Marco, el aviso y «Intentar otra
    vez», y al desbloquearla se abre (RF-TAL-19);
  - con la pantalla vieja respondida como si no existiera, intentar otra vez
    la abre (RF-TAL-19).
- `aplicaciones/talento/src/menu.test.ts`: toda ruta fuera de
  `RUTAS_SIN_CUENTA` tiene su pantalla diferida (RF-TAL-27).
- `pruebas-e2e/peso.e2e.ts` no cambia, y en `main` pasa con más margen.
- Siguen pasando las pruebas de punta a punta de las pantallas que se parten,
  sin cambiar sus aserciones.

## Riesgos

- Sin internet al abrir una pantalla: la página lo dice dentro del Marco y
  deja intentar otra vez. Es la prueba de arriba.
- Una versión nueva publicada mientras la página está abierta: intentar otra
  vez recarga y trae la nueva. Es la prueba de arriba.
- Dos personas a la vez: no aplica. No cambia ningún dato.
- Una persona sin ayuda: ve «Un momento, por favor» como hoy, y si falla, una
  frase que dice qué hacer y un botón.

## Qué no cambia

- El techo de 902 KiB y `peso.e2e.ts`.
- Lo que muestra cada pantalla, lo que carga y lo que revisa el servidor.
- Zod en la web, que es R23.

## Skills y revisores

`pantalla` y `textos`, y `revisor-de-pantallas` para el error dentro del Marco.
