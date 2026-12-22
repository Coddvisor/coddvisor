# `migraciones-talento-comunidad/`: solo la base pública

Llega solo a `coddvisor-talento-comunidad`: las cuentas, los negocios y sus accesos, Talento y la comunidad.
No crea ni llena una tabla del ERP. Lo que necesitan las dos bases va en `../migraciones-comun/`.
Se sella en `../migraciones.candado.json` con `pnpm candado`, y va después de lo último de la base pública.
La lista de qué es de quién está en `../destinos.ts`, y la explica la regla 6 de BD-15 en `arquitectura/bases/02-base-de-datos.md`.
