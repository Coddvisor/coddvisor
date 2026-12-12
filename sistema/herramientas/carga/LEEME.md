# Pruebas de carga con k6

> **No la corra por ahora.** Desde el 11-dic-2026, `/api` de `app.coddvisor.com`
> ya no llega a la función: el Worker responde 410 «no_disponible» sin llamar a
> nadie (`arquitectura/propuestas/retirar-la-entrada-vieja.md`). Los tres
> escenarios medirían esa respuesta, no la función ni la base. Se apunta al
> servidor nuevo cuando tenga base real; adónde, lo dice la propuesta, en «Lo que
> queda pendiente». Lo de abajo describe cómo funcionaba. `npm run probar:entrar`,
> que se nombra abajo, también se retiró.

Miden cuánto tarda el panel cuando muchos pedidos llegan a la vez, y si cada
pedido recibe lo de su negocio y nada de otro. Son los puntos 5 y 7 de «Lo que
falta probar en el proyecto real» (`sistema/supabase/LEEME.md`). El porqué de
k6 y de cada decisión está en
[arquitectura/propuestas/pruebas-de-carga.md](../../../arquitectura/propuestas/pruebas-de-carga.md).

La prueba pasa por el panel (`app.coddvisor.com`) como una persona: el Worker,
su freno y la función. Nunca llama directo a Supabase y nadie recibe el secreto
del Worker.

## Los tres escenarios

| Escenario | Qué pide | Para qué |
|---|---|---|
| `comparacion` | `/api/negocios` sin sesión. El servicio responde 401 antes de tocar la base | Mide el viaje: la red, el Worker y la función. No usa cuentas |
| `negocios` | Cada vuelta, con la sesión de una cuenta de prueba: `/api/negocio?id=` de su negocio y `/api/negocios`. Las cuentas se turnan | Los puntos 5 y 7. Cada respuesta se revisa: tiene que traer su negocio y ninguno de las otras cuentas |
| `techo` | Lo mismo que `negocios`, con el ritmo que sube por etapas | Dónde empiezan los fallos o las esperas. El resumen dice cómo le fue a cada etapa |

Lo que cuesta la base es la diferencia entre `negocios` y `comparacion`. Las
máquinas de GitHub suelen estar en Estados Unidos y la base en São Paulo: por
eso los tiempos se leen contra la comparación, y no solos.

## Los ritmos y el freno del Worker

El freno del Worker deja 600 pedidos por minuto a cada IP en `/api`, o sea 10 por
segundo (`FRENOS.api` en `aplicaciones/repartidor/configuracion.ts`). Para mandar
más, la prueba corre en varias máquinas a la vez, cada una con su IP.

Los ritmos están en [escenarios.json](escenarios.json), por máquina:

- `maquinas`: en cuántas máquinas corre a la vez.
- `vueltasPorSegundo` y `duracionS`: el ritmo fijo y cuánto dura. En `techo`,
  `etapas`: cada una sube hasta su ritmo en su duración.
- Una vuelta de `comparacion` es un pedido; una de `negocios` y `techo`, dos.
- `usuarios`: cuántos usuarios virtuales de k6 tiene listos y cuántos puede
  sumar si las respuestas se demoran. k6 mantiene el ritmo aunque el servidor
  se demore: así la demora se ve.

Una prueba (`pruebas/revisar.test.mjs`) exige que ninguna máquina pase del
freno. Un pedido frenado (429) se cuenta aparte: dice que el freno funciona, no
que el sistema falla, y no entra en los tiempos.

Con los ritmos de hoy, `negocios` manda 48 pedidos por segundo durante cinco
minutos (unos 14 400) y `techo` llega a 60 por segundo (unos 12 000 en total).
Cada pedido cuenta para las 2 millones de llamadas al mes del plan Pro de
Supabase: una corrida gasta menos del 1 %.

## Las metas

Están en [metas.json](metas.json): el percentil 95 y el 99 de cada pedido, en
milisegundos, y la parte de pedidos fallidos que se acepta. Hoy están vacías
(`null`): la prueba solo mide. Las metas salen de la primera medición y entran
con su propia solicitud. Si una meta no se cumple, la corrida sale en rojo.

Lo que no es una meta, porque no se elige: que una respuesta traiga el negocio
de otra cuenta. Con una sola, la corrida sale en rojo.

## Antes de correr

1. **El registro tiene que estar apagado.** La prueba carga el proyecto real.
   Con clientes adentro no se corre ahí: hace falta un proyecto aparte, que se
   contrata.
2. **Para `negocios` y `techo`, las cuentas de prueba.** Dos o más, cada una
   dueña de su propio negocio de prueba, que no se usa para nada más. Cómo
   nacen con el registro apagado está por decidir (ver «Lo que falta», abajo).
   `comparacion` no las necesita.
3. **Sus sesiones, en el secreto `CODDVISOR_CARGA_SESIONES`** del entorno
   `base-real` (GitHub, Settings, Environments; lo hace un administrador). Va
   como una lista JSON, una entrada por cuenta:

   ```json
   [
     { "sesion": "el valor de la cookie __Host-coddvisor-sesion", "negocio": "el id de su negocio de prueba" },
     { "sesion": "...", "negocio": "..." }
   ]
   ```

   Para cada cuenta: entre en `app.coddvisor.com` con esa cuenta, en una
   ventana privada del navegador. En las herramientas de desarrollo
   (Aplicación, Cookies), copie el valor de `__Host-coddvisor-sesion`. El id
   del negocio es el que va después de `negocio=` en la dirección de su inicio. La sesión vence
   pronto (lo que diga Supabase Auth para el pase; por omisión, una hora): se
   copia justo antes de correr. La prueba no entra sola: entrar con contraseña
   pide la prueba de que es una persona, y no se la salta.

## Cómo se corre

En GitHub: **Actions**, **Prueba de carga**, **Run workflow**, elija el
escenario y **Run**. Corre en el entorno `base-real`: si ese entorno pide una
aprobación, una sola deja correr todas las máquinas. Va en la misma fila que
las migraciones y los despliegues.

Mientras corre, mire en el panel de Supabase cuántas conexiones usa el
repartidor de conexiones y cuántas copias de la función hay.

**Al terminar, toque «Salir» en cada ventana** donde copió una sesión: el
servicio la anota como cerrada y la copia deja de servir. Después, vacíe el
secreto.

En esta computadora, contra el modo de prueba (`npm run probar:entrar`), con k6
2.4.0 bajado de su página de versiones y comparado con su huella:

```bash
CODDVISOR_CARGA_ESCENARIO=comparacion CODDVISOR_CARGA_DESTINO=http://localhost:8080 K6_NO_USAGE_REPORT=true k6 run herramientas/carga/carga.js
```

Para `negocios` en el modo de prueba, las sesiones se copian igual, entrando
en `http://localhost:8080` con las cuentas de ejemplo. Ahí la base es una sola
conexión en memoria: sirve para ver que el guion anda, no para medir.

## Cómo se lee

Cada máquina escribe su resumen al final del registro y lo deja como artefacto
de la corrida (`prueba-de-carga-<escenario>-maquina-<n>`):

- `resumen.json`: cuántos pedidos salieron bien, frenados y fallidos; cuántas
  respuestas trajeron el negocio de otra cuenta; la mediana, el percentil 95,
  el 99 y el más lento de cada pedido; en `techo`, lo mismo por etapa; y qué
  meta no se cumplió.
- `datos-de-k6.json`: todo lo que midió k6, para mirar con más detalle.

Ninguno lleva las sesiones.

## Los archivos

| Archivo | Qué es |
|---|---|
| `carga.js` | El guion de k6. Pide y anota; no decide nada |
| `revisar.js` | Lo que decide: el ritmo, las metas, las sesiones y si una respuesta es de su negocio. No importa nada de k6 ni de Node |
| `escenarios.json` | Los ritmos, las duraciones y las máquinas |
| `metas.json` | Las metas de tiempo y de fallidos |
| `pruebas/` | Las pruebas de `revisar.js` y del flujo, que corren con `npm run verificar` |
| `.github/workflows/prueba-de-carga.yml` | El flujo «Prueba de carga» |

Los guiones van en JavaScript y quedan fuera de la revisión de tipos: k6 tiene
su propio motor y no corre en Node.

## Lo que falta

- **Cómo nacen las cuentas y los negocios de prueba con el registro apagado.**
  Hoy una cuenta solo nace con Google y «Abra su negocio», y con el registro
  apagado eso es la excepción única de la cuenta del fundador
  (`sistema/supabase/LEEME.md`). Hasta decidirlo, corre solo `comparacion`.
- **Si las máquinas de GitHub salen siempre por IP distintas.** Se nota en la
  primera corrida: si dos comparten IP, sus pedidos salen frenados y no
  fallidos.
- **Si Cloudflare desafía el tránsito que sale de GitHub.** También se ve en la
  primera corrida.
