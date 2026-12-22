# `migraciones-gestion/`: solo la base del ERP

Llega solo a `coddvisor-gestion`: medios de cobro, caja, ventas, compras y gastos, catálogo, inventario, contabilidad, clientes y proveedores, facturación y las reglas de cada tienda. Su primer archivo retira Talento de la base del ERP.
No crea ni llena una tabla de las cuentas, de Talento ni de la comunidad: sus filas de permisos van en `../migraciones-comun/`.
Se sella en `../migraciones-gestion.candado.json` con `pnpm candado`, y va después de lo último de la base del ERP.
La lista de qué es de quién está en `../destinos.ts`, y la explica la regla 6 de BD-15 en `arquitectura/bases/02-base-de-datos.md`.
