// Lo que comparten las pruebas del revisor de terceros: una base con dos
// negocios y puertas de prueba de tesorería que llaman a las de terceros.
import type { PGlite } from "@electric-sql/pglite";
import { baseMigrada } from "./apoyo.ts";
import { type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

export async function baseConTerceros(): Promise<{ db: PGlite; a: Negocio; b: Negocio }> {
  const db = await baseMigrada();
  await sembrarTalento(db);
  const a = await negocioNuevo(db);
  const b = await negocioNuevo(db);
  await db.exec(`
    create function tesoreria.rv_anotar(p text) returns uuid
      language sql security definer set search_path = pg_catalog, pg_temp as 'select terceros.anotar_proveedor(p)';
    create function tesoreria.rv_sugerir(p text) returns table (id uuid, nombre text)
      language sql security definer set search_path = pg_catalog, pg_temp as 'select * from terceros.sugerir(p)';
    create function tesoreria.rv_nombres(p uuid[]) returns table (id uuid, nombre text)
      language sql security definer set search_path = pg_catalog, pg_temp as 'select * from terceros.nombres(p)';
    select nucleo.preparar_puerta('tesoreria.rv_anotar(text)');
    select nucleo.preparar_puerta('tesoreria.rv_sugerir(text)');
    select nucleo.preparar_puerta('tesoreria.rv_nombres(uuid[])');
    grant execute on function tesoreria.rv_anotar(text), tesoreria.rv_sugerir(text),
      tesoreria.rv_nombres(uuid[]) to coddvisor_app;
  `);
  return { db, a, b };
}
