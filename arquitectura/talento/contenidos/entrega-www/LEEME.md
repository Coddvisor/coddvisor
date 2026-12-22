# Entrega para el sitio (Coddvisor/web)

Esta carpeta trae lo construido para `www.coddvisor.com`, que vive en otro
repositorio (`Coddvisor/web`). Desde esta sesión no se puede escribir en ese
repositorio, así que todo viaja como una serie de parches de Git, listos para
aplicar. **Nada se ha subido a `Coddvisor/web` ni se ha publicado.**

## Qué hay

| Carpeta | Qué es |
|---|---|
| `parches/` | 22 parches (`0001` a `0022`), en orden, hechos con `git format-patch` sobre el commit `d02ba3b` de `Coddvisor/web` |
| `capturas/` | Seis capturas a 375 px de lo que sale: el índice de guías, una guía, y las tres herramientas nuevas (la de ofertas, con formulario y con resultado) |

## Qué hace la serie

| Parches | Qué trae |
|---|---|
| 0001 a 0006 | La sección `/talento/guias/`: el índice, la página de cada guía, el lector del encabezado `[texto]{dato=clave}`, las reglas de publicación (solo sale lo `verificado`, `con revisor` o `publicado en www`), el mapa del sitio, la entrada del menú apagada y las pruebas. Copia las cuatro guías que pueden salir sin revisor externo (TAL-G-01, 03, 04 y 16) |
| 0007 a 0010 | Herramienta **Compare dos ofertas de trabajo**: la cuenta exacta, la pantalla y su página |
| 0011 a 0018 | Herramienta **Aviso a un familiar antes de ir**: el mensaje para avisar a quien uno quiere adónde va y a qué hora vuelve. Crea el tema «Buscar trabajo». (0013 y 0018 son ruido de la integración: uno agrega un `LEEME.md.rej` y el otro lo quita. El resultado final no tiene ese archivo) |
| 0019 a 0021 | Herramienta **¿Cuánto debo vender?**: cuánto vender al mes y al día para cubrir los gastos y ganar lo que usted quiere |
| 0022 | Mueve «Compare dos ofertas» al tema «Buscar trabajo» |

## Cómo se aplica

En una copia limpia de `Coddvisor/web`, en el commit `d02ba3b` (o uno que no haya
tocado `src/datos/herramientas.ts`, `temas.ts`, `LEEME.md` ni
`pruebas/paginas-interiores.test.mjs`):

```bash
git am arquitectura/talento/contenidos/entrega-www/parches/*.patch
```

```bash
npm ci --ignore-scripts && npm run verificar
```

Si `git am` se detiene en un parche, `git am --abort` y se avisa; no se
fuerza con `--3way` ni a mano sin mirar.

## Lo que se comprobó

- Aplicados los 22 parches en una copia limpia de `d02ba3b`: aplican sin
  conflictos y dan el mismo árbol que la rama integrada.
- `npm run verificar` sobre esa rama: 53 páginas, 798 pruebas, 797 pasan,
  0 fallan, 0 canceladas, 1 pendiente (`montos-iguales`, un `test.todo` que ya
  estaba antes). La única prueba tocada es `montos.test.mjs`, y solo para
  **agregar** la entrada de la herramienta nueva.
- Las tres herramientas, a 375 px, con datos de ejemplo contra los casos de la
  ficha: «¿Cuánto debo vender?» da S/ 11,666.67 al mes y S/ 448.72 por día;
  «Compare dos ofertas» da S/ 1,136.00 después de gastos en la oferta A; el
  aviso trae el nombre del lugar y «Le escribo al llegar y al salir».
- Pedidos a otros servidores: «Compare dos ofertas» y «Aviso a un familiar» no
  hacen ninguno. «¿Cuánto debo vender?» hace, como `precio-y-margen`, el
  mismo pedido que ya hace el bloque «Preguntas de otros dueños»: manda solo la
  ruta de la página, nunca lo que la persona escribe.
- Cada parche pasó por un revisor independiente y un arreglador. Encontraron y
  se corrigieron, entre otros: un archivo (`src/datos/talento.ts`) que no
  estaba en Git y hacía que una copia limpia no compilara, topes escritos a mano
  en los mensajes de ofertas (pasaron a ser datos), una cifra cortada en la
  imagen de vender y afirmaciones de «Aviso a un familiar» que iban más allá de
  sus fuentes.

## Lo que sigue abierto

1. **Entrar al repositorio del sitio.** Alguien con acceso a `Coddvisor/web`
   aplica los parches, abre la solicitud y un administrador la une. Esta sesión
   no lo puede hacer.
2. **Talento sigue apagado.** El interruptor es
   `src/datos/talento.ts` (`abierto: false`). Mientras esté apagado, las guías
   no invitan a Talento y el pie sigue diciendo «En desarrollo».
3. **Solo sale lo verificado.** En producción solo se compilan las piezas con
   estado `verificado`, `con revisor` o `publicado en www`. Todo lo escrito está
   en `borrador`; las que piden abogado o contador no salen hasta que lo lean.
   Con `TALENTO_VER_BORRADORES=1` se ven con la insignia «Borrador» y sin
   indexar.
4. **Las páginas de `/talento/guias/` llevan hoy el encabezado y el pie del
   negocio** («Quiero probarlo», el menú de dueños). Choca con la decisión 6,
   todavía abierta. Gravedad baja.
5. **La marca de origen.** La invitación a Talento usa `?de=herramienta` también
   en las guías, y `empleo.origen_de_visita` necesita una migración para
   aceptar las marcas nuevas (`herramienta`, `compartido`) antes de encender la
   invitación.
6. **Fechas entre comillas.** Las piezas originales de Talento traen la fecha sin
   comillas. Al copiarlas al sitio hay que ponérselas (el lector del sitio lo
   exige).
7. **Cuatro títulos de fuentes oficiales con tuteo** (carnet-de-sanidad:32,
   certificado-de-trabajo:40, liquidacion…:97, preguntas-de-entrevista-por-oficio:17)
   harían fallar `textos.test` al copiarlas.
8. **Claves de datos con nombres distintos** para el mismo hecho
   (`liquidacion_plazo` y `plazo_liquidacion`, `tregistro_alta` y
   `alta_t_registro`, `mype_beneficios_vigentes` y `beneficios_mype`,
   `pago_sueldo_billetera` y `pago_entidad_elegida`). Hay que unificarlas antes
   de publicar.
9. **Ninguna cifra de ley la ha leído un abogado o un contador.**
