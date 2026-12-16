// RNF-SEG-05: ningún asistente de IA cambia la base real. El conector de
// Supabase que arranca cada sesión desde .mcp.json va en solo lectura, atado a
// un solo proyecto, con la llave que se le nombra aparte y sin las
// herramientas que escriben (R9, T45; plan, parte P).
//
// Promete: si alguien le quita «--read-only», la referencia del proyecto o el
// bloqueo de una herramienta que escribe, esta prueba falla.
// Asume: los nombres de las herramientas que escriben son los del servidor
// fijado en .mcp.json (@supabase/mcp-server-supabase). Al subir su versión se
// revisan contra la nueva (LEEME de .claude, «El conector de la base»).
// No cubre: el conector de Supabase que cada persona puede haber conectado a su
// cuenta de Claude, que no vive en el repositorio.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string): unknown => JSON.parse(readFileSync(join(raiz, ruta), "utf8"));

interface Entorno {
  readonly SUPABASE_ACCESS_TOKEN?: string;
}
interface Servidor {
  readonly command?: string;
  readonly args?: readonly string[];
  readonly env?: Entorno;
  readonly url?: string;
}
interface Mcp {
  readonly mcpServers: Readonly<Record<string, Servidor>>;
}
interface Ajustes {
  readonly enabledMcpjsonServers?: readonly string[];
  readonly permissions: { readonly deny: readonly string[] };
}

const PAQUETE = "@supabase/mcp-server-supabase";
const DIRECCION = "mcp.supabase.com";

/** Lo que escribe, borra, despliega o cuesta dinero, con el nombre de cada herramienta. */
const ESCRIBEN = [
  "apply_migration",
  "execute_sql",
  "deploy_edge_function",
  "create_edge_function_secret",
  "create_project",
  "pause_project",
  "restore_project",
  "confirm_cost",
  "create_branch",
  "delete_branch",
  "merge_branch",
  "reset_branch",
  "rebase_branch",
  "create_notebook",
  "run_notebook",
  "delete_notebook",
  "submit_feedback",
  "delete_feedback",
  "update_storage_config",
] as const;

function esDeSupabase(s: Servidor): boolean {
  const palabras = [s.command ?? "", ...(s.args ?? []), s.url ?? ""];
  return palabras.some((p) => p.includes(PAQUETE) || p.includes(DIRECCION));
}

/** ¿Alguna regla de «deny» de Claude Code niega esa herramienta? «*» vale por cualquier cosa. */
function negada(deny: readonly string[], herramienta: string): boolean {
  return deny.some((regla) => {
    const forma = regla.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp(`^${forma}$`).test(herramienta);
  });
}

/** Una referencia escrita (20 letras) o una variable con un respaldo que no es vacío. */
const REFERENCIA = /^(?:[a-z]{20}|\$\{[A-Z_]+:-[a-z][a-z-]*\})$/;

function faltasDelServidor(nombre: string, s: Servidor): string[] {
  const faltas: string[] = [];
  if (s.url !== undefined) {
    const u = new URL(s.url.replace(/\$\{[^}]*\}/g, "variable"));
    if (u.searchParams.get("read_only") !== "true") faltas.push(`${nombre}: falta read_only=true`);
    if (!u.searchParams.get("project_ref")) faltas.push(`${nombre}: falta project_ref`);
    return faltas;
  }
  const args = s.args ?? [];
  if (!args.includes("--read-only")) faltas.push(`${nombre}: falta --read-only`);

  const referencia = args
    .find((a) => a.startsWith("--project-ref="))
    ?.slice("--project-ref=".length);
  if (referencia === undefined || !REFERENCIA.test(referencia))
    faltas.push(`${nombre}: falta --project-ref con la referencia del proyecto`);

  // Con la referencia vacía, el servidor ofrece las herramientas de la cuenta
  // entera. La lista de grupos las deja fuera pase lo que pase.
  const grupos = args.find((a) => a.startsWith("--features="))?.slice("--features=".length);
  if (grupos === undefined || grupos.split(",").includes("account"))
    faltas.push(`${nombre}: falta --features sin el grupo «account»`);

  const paquete = args.find((a) => a.startsWith(PAQUETE));
  if (paquete === undefined || !/@\d+\.\d+\.\d+$/.test(paquete))
    faltas.push(`${nombre}: la versión del servidor no está fija`);

  const llave = s.env?.SUPABASE_ACCESS_TOKEN;
  if (llave === undefined || !/^\$\{(?!SUPABASE_ACCESS_TOKEN\b)[A-Z_]+:-\}$/.test(llave))
    faltas.push(`${nombre}: la llave sale de una variable propia del conector, sin respaldo`);
  if (args.some((a) => a.startsWith("--access-token")))
    faltas.push(`${nombre}: la llave no va en los argumentos`);
  return faltas;
}

function faltasDelConector(mcp: Mcp, ajustes: Ajustes): string[] {
  const conectores = Object.entries(mcp.mcpServers).filter(([, s]) => esDeSupabase(s));
  if (conectores.length === 0) return [".mcp.json no declara el conector de Supabase"];
  return conectores.flatMap(([nombre, s]) => [
    ...faltasDelServidor(nombre, s),
    ...ESCRIBEN.filter((h) => !negada(ajustes.permissions.deny, `mcp__${nombre}__${h}`)).map(
      (h) => `${nombre}: ${h} no está negada`,
    ),
  ]);
}

const mcp = leer(".mcp.json") as Mcp;
const ajustes = leer(".claude/settings.json") as Ajustes;

/** El .mcp.json de hoy con el conector cambiado. */
function conElConector(cambiar: (s: Servidor) => Servidor): Mcp {
  return {
    mcpServers: Object.fromEntries(
      Object.entries(mcp.mcpServers).map(([n, s]) => [n, esDeSupabase(s) ? cambiar(s) : s]),
    ),
  };
}
const sinArgumento = (prefijo: string) => (s: Servidor) => ({
  ...s,
  args: (s.args ?? []).filter((a) => !a.startsWith(prefijo)),
});

describe("RNF-SEG-05: el conector de la base solo lee", () => {
  it("RNF-SEG-05: el conector del repositorio no tiene ninguna falta", () => {
    assert.deepEqual(faltasDelConector(mcp, ajustes), []);
  });

  it("RNF-SEG-05: falla si se quita --read-only", () => {
    const faltas = faltasDelConector(conElConector(sinArgumento("--read-only")), ajustes);
    assert.deepEqual(faltas, ["base-de-talento: falta --read-only"]);
  });

  it("RNF-SEG-05: falla sin la referencia del proyecto, o con una vacía", () => {
    const vacia = (s: Servidor) => ({
      ...s,
      args: (s.args ?? []).map((a) => (a.startsWith("--project-ref=") ? "--project-ref=" : a)),
    });
    for (const cambio of [sinArgumento("--project-ref"), vacia])
      assert.deepEqual(faltasDelConector(conElConector(cambio), ajustes), [
        "base-de-talento: falta --project-ref con la referencia del proyecto",
      ]);
  });

  it("RNF-SEG-05: falla si el conector ofrece las herramientas de la cuenta entera", () => {
    assert.deepEqual(faltasDelConector(conElConector(sinArgumento("--features")), ajustes), [
      "base-de-talento: falta --features sin el grupo «account»",
    ]);
  });

  it("RNF-SEG-05: falla si la llave va escrita o es la llave general de la cuenta", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: es el texto que iría en .mcp.json.
    for (const llave of ["sbp_escrita_a_mano", "${SUPABASE_ACCESS_TOKEN:-}"]) {
      const cambio = (s: Servidor) => ({ ...s, env: { SUPABASE_ACCESS_TOKEN: llave } });
      assert.deepEqual(faltasDelConector(conElConector(cambio), ajustes), [
        "base-de-talento: la llave sale de una variable propia del conector, sin respaldo",
      ]);
    }
  });

  it("RNF-SEG-05: falla si una herramienta que escribe queda sin negar", () => {
    const sinNegarlas: Ajustes = { permissions: { deny: [] } };
    const faltas = faltasDelConector(mcp, sinNegarlas);
    assert.lengthOf(faltas, ESCRIBEN.length);
    assert.include(faltas, "base-de-talento: apply_migration no está negada");
  });

  it("RNF-SEG-05: un conector de Supabase por dirección también lleva sus dos candados", () => {
    const porDireccion: Mcp = {
      mcpServers: { "base-de-talento": { url: "https://mcp.supabase.com/mcp" } },
    };
    assert.includeMembers(faltasDelConector(porDireccion, ajustes), [
      "base-de-talento: falta read_only=true",
      "base-de-talento: falta project_ref",
    ]);
  });

  it("RNF-SEG-05: el conector no arranca solo en una sesión: cada persona lo aprueba", () => {
    for (const [nombre, s] of Object.entries(mcp.mcpServers))
      if (esDeSupabase(s)) assert.notInclude(ajustes.enabledMcpjsonServers ?? [], nombre);
  });
});
