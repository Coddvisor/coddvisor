// Revisión adversaria de R9 solicitud 4: lo que arma el despliegue de Talento.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { configuracionDeWranglerDeTalento, revisarOrigenDeTalento, SISTEMA } from "../despliegue.ts";

const base = { sistema: SISTEMA, paginas: "/ruta/de/ensayo/dist", proyecto: "abcdefghijklmnopqrst", region: "sa-east-1", origen: "https://talento.coddvisor.test" };
const rechaza = (cambios: Partial<typeof base>): void => { assert.throws(() => configuracionDeWranglerDeTalento({ ...base, ...cambios })); };

describe("adversaria R9-S4: el origen de Talento", () => {
  for (const origen of ["https://talento.coddvisor.test.", "https://Talento.coddvisor.test", "https://talento.coddvisor.test:443", "https://talento.coddvisor.test:8443", "https://talento.workers.dev.", "https://x.workers.dev", "https://workers.dev", "https://x.pages.dev",
    "https://x.workers.dev/", "https://talento.coddvisor.test/ruta", "http://talento.coddvisor.test", "https://usuario@talento.coddvisor.test", " ", "", "https://localhost", "https://xn--talento-9ya.test"]) {
    it(`rechaza «${origen}»`, () => rechaza({ origen }));
  }
  it("rechaza una dirección numérica (IP), que no es un nombre de Talento", () => rechaza({ origen: "https://127.0.0.1" }));
  it("rechaza «https://10.0.0.5», que no es un nombre", () => rechaza({ origen: "https://10.0.0.5" }));
});

describe("adversaria R9-S4: la configuración del Worker de Talento", () => {
  it("no declara routes, dominio, workers_dev ni vista previa; y las variables no llevan nada del panel ni el secreto", () => {
    const c = configuracionDeWranglerDeTalento(base);
    for (const clave of ["routes", "route", "custom_domains", "zone_id", "triggers", "kv_namespaces", "services"]) assert.equal(clave in c, false, clave);
    assert.equal(c.workers_dev, false);
    assert.equal(c.preview_urls, false);
    const vars = Object.keys(c.vars as object);
    assert.deepEqual(vars.sort(), ["CODDVISOR_TALENTO_DIRECCION", "CODDVISOR_TALENTO_FUNCION_DIRECCION", "CODDVISOR_TALENTO_REGION"]);
    assert.ok(!JSON.stringify(c).includes("SECRETO"));
  });
  it("rechaza páginas bajo prototipos/ aunque lleguen por un enlace simbólico", async () => {
    const raiz = await mkdtemp(path.join(tmpdir(), "adv-"));
    const maqueta = path.join(raiz, "prototipos", "talento");
    await mkdir(maqueta, { recursive: true });
    await writeFile(path.join(maqueta, "index.html"), "<html>");
    const enlace = path.join(raiz, "dist");
    await symlink(maqueta, enlace);
    rechaza({ paginas: enlace });
  });
  it("rechaza páginas de la maqueta escritas con otras mayúsculas (en un disco que no distingue)", () => rechaza({ paginas: "/repo/Prototipos/talento" }));
  it("rechaza páginas con «..» que entran a prototipos/", () => rechaza({ paginas: "/repo/aplicaciones/talento/../../prototipos/talento" }));
  it("rechaza páginas relativas dentro de prototipos/", () => rechaza({ paginas: "prototipos/talento" }));
  it("la región del Worker, como la de la función, solo puede ser sa-east-1 (RNF-PRI-04)", () => rechaza({ region: "us-east-1" }));
  it("el proyecto no puede traer nada que cambie la dirección de la función", () => {
    for (const proyecto of ["abcdefghijklmnopqrst.evil.test/x#", "abcdefghijklmnopqrs/", "ABCDEFGHIJKLMNOPQRST", "abcdefghijklmnopqrst\n"]) rechaza({ proyecto });
  });
});
void revisarOrigenDeTalento;
