// Cómo llegan una cuenta y un negocio a la base del ERP, coddvisor-gestion,
// mientras no existe la ficha.
//
// Una cuenta y un negocio no nacen en esa base: nacen en Talento, y la ficha de
// cada negocio los trae, con el mismo identificador. La ficha todavía no existe
// (paso 12 de arquitectura/propuestas/bases-por-producto.md). Aquí se escriben,
// como dueña de la base, las filas que la ficha dejaría: personaConCuenta y
// negocioDeLaFicha. Cuando exista su puerta, esas dos la llaman y quien las usa
// no cambia.
//
// Las usan las pruebas del servidor (sistema-apoyo.ts) y el ensayo de la web
// (aplicaciones/web/pruebas-e2e/ensayo/), que no corre dentro de Vitest: este
// archivo no lo importa. Es solo para las pruebas.
import type { Perfil } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { negocioEnPeru, perfil, permitirAlta } from "./apoyo.ts";
import type { Escenario } from "./postulaciones-apoyo.ts";

/** Lo que Google responde que dio, como queda anotado al entrar de verdad. */
const ALCANCE_DE_GOOGLE = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
].join(",");

/** Una persona con su cuenta, lista para entrar al sistema. */
export interface PersonaDelSistema {
  readonly p: Perfil;
  readonly cuenta: string;
}

/**
 * Una persona con su cuenta de Google en la base del ERP, como la dejaría la
 * ficha. Con quien, la misma persona que ya nació en Talento: la cuenta tiene
 * el mismo identificador en las dos bases.
 *
 * El alta permitida la pide hoy la base para toda cuenta que nace
 * (identidad.revisar_alta_de_cuenta). Si la cuenta que trae la ficha también
 * la necesita, lo resuelve el plan de la ficha.
 */
export async function personaConCuenta(
  e: Pick<Escenario, "dueno">,
  quien: PersonaDelSistema = { p: perfil(), cuenta: crypto.randomUUID() },
): Promise<PersonaDelSistema> {
  const { p, cuenta } = quien;
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  await e.dueno(
    `with cuenta as (
       insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
       values ($1::uuid, $2, $3, true))
     insert into control.proveedor_cuenta (id, cuenta_id, proveedor, id_en_proveedor, alcance)
     values (gen_random_uuid(), $1::uuid, 'google', $4, $5)`,
    [cuenta, p.name, p.email, p.sub, ALCANCE_DE_GOOGLE],
  );
  return { p, cuenta };
}

/**
 * Un negocio del Perú de esa persona en la base del ERP, como lo dejaría la
 * ficha: el negocio con su empresa y su local, ella como dueña principal y el
 * sistema dado por el equipo. Todo en una sentencia: entero o nada, como la
 * ficha. No trae lo de fábrica (los módulos y los medios): eso lo pone el
 * sistema cuando la persona elige el negocio. Tampoco dice quién creó cada
 * fila: lo decide el plan de la ficha, y ninguna prueba lo mira.
 */
export async function negocioDeLaFicha(
  e: Pick<Escenario, "dueno">,
  persona: Pick<PersonaDelSistema, "cuenta">,
  {
    nombre = "Pollería de Prueba",
    pais,
    conElSistema = true,
  }: {
    nombre?: string;
    /** Otro país que el del negocio de prueba. */
    pais?: string;
    /** Falso: un negocio al que el equipo todavía no le dio el sistema. */
    conElSistema?: boolean;
  } = {},
): Promise<{ negocioId: string; localId: string; ruc: string }> {
  const ruc = rucDePrueba();
  const { empresa, local } = negocioEnPeru(ruc, nombre);
  const [negocioId, localId] = [crypto.randomUUID(), crypto.randomUUID()];
  await e.dueno(
    `with negocio as (
       insert into nucleo.tenant (id, nombre) values ($1::uuid, $4)),
     empresa as (
       insert into nucleo.empresa (tenant_id, id, identificador_tributario, pais_codigo)
       values ($1::uuid, $5::uuid, $6, $7)),
     sede as (
       insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
       values ($1::uuid, $2::uuid, $5::uuid, $8, $9, $10, $11)),
     membresia as (
       insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
       values ($1::uuid, $12::uuid, $3::uuid, true, 'activa')),
     asignacion as (
       insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
       values ($1::uuid, gen_random_uuid(), $12::uuid, 'dueno'))
     insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde)
     select gen_random_uuid(), $1::uuid, 'sistema', now() - interval '1 minute' where $13::boolean`,
    [
      negocioId,
      localId,
      persona.cuenta,
      nombre,
      crypto.randomUUID(),
      empresa.identificadorTributario,
      pais ?? empresa.paisCodigo,
      local.nombre,
      local.direccion,
      local.distrito,
      local.zonaHoraria,
      crypto.randomUUID(),
      conElSistema,
    ],
  );
  return { negocioId, localId, ruc };
}
