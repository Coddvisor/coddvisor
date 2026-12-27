// RF-TAL-55: el ensayo de las copias de Talento (.github/workflows/copias-de-respaldo.yml)
// sigue corriendo: su gente inventada entra como el equipo, y el equipo entra con Google.
import { readFile } from "node:fs/promises";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { expect, it } from "vitest";
import { sembrarPeru } from "../publico.ts";

const ENSAYO = new URL(
  "../../../../sistema/herramientas/copias/ensayo-talento.sql",
  import.meta.url,
);

it("RF-TAL-55: el ensayo de las copias entra como el equipo", async () => {
  const db = await baseMigrada();
  try {
    await sembrarPeru((q, v) => db.query(q, [...v]));
    const falla = await db.exec(await readFile(ENSAYO, "utf8")).then(
      () => null,
      (e: Error) => e.message,
    );
    expect(falla).toBeNull();
  } finally {
    await db.close();
  }
}, 120_000);
