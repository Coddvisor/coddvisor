// RNF-SEG-05: ningún asistente de IA cambia la base real. El conector de
// Supabase que arranca cada sesión desde .mcp.json va en solo lectura, atado a
// un solo proyecto, con la llave que se le nombra aparte y sin las
// herramientas que escriben (R9, T45; plan, parte P).
//
// Promete: si alguien le quita «--read-only», la referencia del proyecto o el
// bloqueo de una herramienta que escribe, le suma un grupo o un argumento, o lo
// deja arrancar sin aprobación, esta prueba falla. El cierre de la pared lo
// vigila sistema/herramientas/pared.test.mjs.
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
  readonly enableAllProjectMcpServers?: boolean;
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

// Los argumentos son una lista exacta. npx se queda con lo que va antes del
// paquete, y el servidor toma la última vez que se repite una bandera.
/** La referencia sale del entorno; sin ella, apunta a un proyecto que no existe. */
// biome-ignore lint/suspicious/noTemplateCurlyInString: es el texto que va en .mcp.json.
const REFERENCIA = "--project-ref=${TALENTO_SUPABASE_PROYECTO:-sin-proyecto}";
/** Sin «account» (la cuenta entera), «debugging» (registros con correos), «branching» ni «storage». */
const GRUPOS = "--features=database,development,functions,docs";

function faltasDelServidor(nombre: string, s: Servidor): string[] {
  const faltas: string[] = [];
  if (s.url !== undefined) {
    const u = new URL(s.url.replace(/\$\{[^}]*\}/g, "variable"));
    if (u.searchParams.get("read_only") !== "true") faltas.push(`${nombre}: falta read_only=true`);
    if (!u.searchParams.get("project_ref")) faltas.push(`${nombre}: falta project_ref`);
    return faltas;
  }
  const [si, paquete = "", ...banderas] = s.args ?? [];
  const version = paquete.startsWith(`${PAQUETE}@`) ? paquete.slice(PAQUETE.length + 1) : "";
  if (s.command !== "npx" || si !== "-y" || !/^\d+\.\d+\.\d+$/.test(version))
    faltas.push(`${nombre}: se arranca con «npx -y», el paquete y su versión fija, en ese orden`);

  if (!banderas.includes("--read-only")) faltas.push(`${nombre}: falta --read-only`);
  if (!banderas.includes(REFERENCIA))
    faltas.push(`${nombre}: falta --project-ref con la referencia del proyecto`);
  if (!banderas.includes(GRUPOS)) faltas.push(`${nombre}: falta ${GRUPOS}, tal cual`);
  const sobran = banderas.filter(
    (b, i) => !["--read-only", REFERENCIA, GRUPOS].includes(b) || banderas.indexOf(b) !== i,
  );
  if (faltas.length === 0 && sobran.length > 0)
    faltas.push(`${nombre}: sobran argumentos: ${sobran.join(" ")}`);

  const llave = s.env?.SUPABASE_ACCESS_TOKEN;
  if (llave === undefined || !/^\$\{(?!SUPABASE_ACCESS_TOKEN\b)[A-Z_]+:-\}$/.test(llave))
    faltas.push(`${nombre}: la llave sale de una variable propia del conector, sin respaldo`);
  return faltas;
}

function faltasDelConector(mcp: Mcp, ajustes: Ajustes): string[] {
  const conectores = Object.entries(mcp.mcpServers).filter(([, s]) => esDeSupabase(s));
  if (conectores.length === 0) return [".mcp.json no declara el conector de Supabase"];
  const solos = ajustes.enableAllProjectMcpServers === true;
  return conectores.flatMap(([nombre, s]) => [
    ...faltasDelServidor(nombre, s),
    ...(solos || ajustes.enabledMcpjsonServers?.includes(nombre)
      ? [`${nombre}: arranca sin que la persona lo apruebe`]
      : []),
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
      "base-de-talento: falta --features=database,development,functions,docs, tal cual",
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

  it("RNF-SEG-05: falla si una bandera va antes del paquete, donde se la queda npx", () => {
    const antes = (s: Servidor) => {
      const args = (s.args ?? []).filter((a) => a !== "--read-only");
      args.splice(1, 0, "--read-only");
      return { ...s, args };
    };
    assert.isNotEmpty(faltasDelConector(conElConector(antes), ajustes));
  });

  it("RNF-SEG-05: falla si una bandera se repite, sobran argumentos o se suman grupos", () => {
    for (const extra of ["--project-ref=", "--features=account,database", "--api-url=x"]) {
      const con = (s: Servidor) => ({ ...s, args: [...(s.args ?? []), extra] });
      assert.isNotEmpty(faltasDelConector(conElConector(con), ajustes), extra);
    }
    const masGrupos = (s: Servidor) => ({
      ...s,
      args: (s.args ?? []).map((a) => (a.startsWith("--features=") ? `${a},branching` : a)),
    });
    assert.isNotEmpty(faltasDelConector(conElConector(masGrupos), ajustes));
  });

  it("RNF-SEG-05: falla si la referencia es la de un proyecto escrito, aun como respaldo", () => {
    for (const ref of [
      "abcdefghijklmnopqrst",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: es el texto que iría en .mcp.json.
      "${TALENTO_SUPABASE_PROYECTO:-abcdefghijklmnopqrst}",
    ]) {
      const con = (s: Servidor) => ({
        ...s,
        args: (s.args ?? []).map((a) =>
          a.startsWith("--project-ref=") ? `--project-ref=${ref}` : a,
        ),
      });
      assert.isNotEmpty(faltasDelConector(conElConector(con), ajustes), ref);
    }
  });

  it("RNF-SEG-05: el conector no arranca solo en una sesión: cada persona lo aprueba", () => {
    for (const cambio of [
      { enableAllProjectMcpServers: true },
      { enabledMcpjsonServers: ["base-de-talento"] },
    ])
      assert.isNotEmpty(faltasDelConector(mcp, { ...ajustes, ...cambio }), JSON.stringify(cambio));
  });

  it("RNF-SEG-05: el conector no ofrece los registros, que traen datos de las personas", () => {
    const con = (s: Servidor) => ({
      ...s,
      args: (s.args ?? []).map((a) => (a.startsWith("--features=") ? `${a},debugging` : a)),
    });
    assert.isNotEmpty(faltasDelConector(conElConector(con), ajustes));
  });
});
