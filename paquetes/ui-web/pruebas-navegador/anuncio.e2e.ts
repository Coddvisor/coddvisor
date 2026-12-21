// El anuncio en un navegador (RF-TAL-19): la región está antes que su texto,
// también cuando la pantalla llega con algo que decir.
import { expect, test } from "@playwright/test";
import { abrir } from "./historias.ts";

const TITULO = "Composición/Anuncio";

test("RF-TAL-19: después de la acción, el texto entra en una región que ya estaba", async ({
  page,
}) => {
  await abrir(page, TITULO, "DespuesDeGuardar");
  const region = page.getByRole("status");
  await expect(region).toBeEmpty();
  await region.evaluate((r) => r.setAttribute("data-la-misma", "si"));
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(region).toHaveText("Guardamos su perfil.");
  await expect(region).toHaveAttribute("data-la-misma", "si");
});

test("RF-TAL-19: si la pantalla llega con algo que decir, primero nace vacía", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((cambios) => {
      for (const c of cambios)
        for (const n of c.addedNodes)
          if (n instanceof HTMLElement) {
            const r = n.matches('[role="status"]') ? n : n.querySelector('[role="status"]');
            if (r)
              document.documentElement.dataset.nacio = r.textContent === "" ? "vacia" : "llena";
          }
    }).observe(document, { childList: true, subtree: true });
  });
  await abrir(page, TITULO, "YaConAlgoQueDecir");
  await expect(page.getByRole("status")).toHaveText("Guardamos su aviso.");
  await expect(page.locator("html")).toHaveAttribute("data-nacio", "vacia");
});
