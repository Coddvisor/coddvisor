# Antes de unir un cambio a `main`

Lista corta. Quien propone el cambio la responde en la solicitud de revisión;
quien revisa la comprueba.

## Quién aprueba

Aprueba cualquier administrador del repositorio: una persona del equipo con el
rol de administrador en GitHub, también quien abrió la solicitud. GitHub no deja
aprobar con una revisión la solicitud propia, por eso `main` no le exige
aprobaciones: quien la abrió la revisa con esta lista y la une. Lo que GitHub sí
exige es que pase la revisión automática. Y en el entorno `base-real` puede
aprobar también quien lanzó la corrida.

Vale para todo lo que antes aprobaba solo el fundador: unir una solicitud,
cambiar una regla o la pared (`.claude/`), corregir una migración (BD-15),
publicar un contrato, aprobar en GitHub lo que corre en el entorno protegido
`base-real` y pedir un gasto. Donde una página, una guía o un comentario
anterior a este cambio nombra al fundador como quien aprueba o decide, desde el
2-dic-2026 es un administrador. Las notas con fecha quedan como historia de
quién aprobó entonces, las migraciones ya selladas no se editan, y las guías
escritas para el fundador las sigue cualquier administrador.

Una sesión de Claude no aprueba ni une: es una herramienta, no una persona del
equipo, y la pared se lo niega. (Cambio del 2-dic-2026: antes aprobaba solo el
fundador.)

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/` (tipos, reglas del código, valores
      fijos, candados, reglas de la base y pruebas).
- [ ] Si hay una migración nueva, está sellada con `npm run candado` y su
      fecha va después de la última migración de `main` (CT-01).
- [ ] Si cambió un vector de un contrato en borrador, está sellado con
      `npm run contratos:sellar`. Publicar uno es un cambio aparte.

## Lo que responde una persona

**Para crecer**
- [ ] ¿Funciona igual con un cliente que con cien mil? ¿Con un local que con cincuenta?
- [ ] ¿Alguna consulta puede traer una lista sin límite?
- [ ] Si mañana entra un segundo país, ¿hay que tocar este código?

**Nada fijo**
- [ ] ¿Quedó algún valor que podría ser distinto para otro cliente, país,
      rubro, plan o fecha? ¿Algún texto, color o formato escrito a mano?
- [ ] ¿Las reglas que dependen de una ley se leen con la fecha del hecho?

**Datos**
- [ ] ¿Se puede repetir la operación sin duplicar nada?
- [ ] ¿Algo se edita o se borra que debería anexarse o cambiar de estado?
- [ ] ¿Las pantallas esconden lo `eliminado` y los reportes cuentan solo lo `activo`?
- [ ] ¿La operación ocurre entera en una transacción?
- [ ] ¿Hay datos personales nuevos? ¿Están marcados?

**Para la persona que lo usa**
- [ ] ¿Lo entiende alguien que nunca usó un programa de gestión?
- [ ] ¿Se llega a la tarea más frecuente en tres toques o menos?
- [ ] ¿Cada error dice qué pasó y qué hacer?
- [ ] ¿Se probó en un teléfono de gama baja, en claro y en oscuro, y sin internet si es la caja?

**Fronteras**
- [ ] ¿El módulo toca solo sus tablas?
- [ ] ¿Cambió algo que ve el exterior (protocolo de la caja, interfaz pública)?
      Entonces lleva versión nueva.

## Cuándo se cambia una regla

Las reglas no son eternas, pero no se saltan en silencio. Para cambiar una:

1. Se escribe qué regla, por qué ya no sirve y qué la reemplaza.
2. Se cambia en el mismo cambio el documento de `arquitectura/bases/` y su
   revisión automática, con una prueba que demuestre la regla nueva.
3. La aprueba un administrador del repositorio (arriba, «Quién aprueba»).
