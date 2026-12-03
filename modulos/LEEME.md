# `modulos/`: un paquete por módulo del negocio

Cada módulo (ventas, caja, inventario, compras…) es un paquete con sus cinco
partes: `contratos/`, `dominio/`, `base/`, `servidor/` y `registro`. La forma,
sus fronteras y quién las hace cumplir están en la skill `modulo` y en
`arquitectura/bases/05-modulos.md`.

Todavía no hay ninguno: el monorepo solo tiene su primera capa, F0. Los módulos
de hoy viven en `sistema/modulos/` y siguen ahí hasta que lo nuevo los
reemplace.
