// El marco con la letra grande del teléfono (RF-TAL-19, EX-18; WCAG 1.4.4 y 1.4.10): a 360 px y con
// la letra al 150 %, nada se sale de lado y los nombres del menú se leen enteros.
import { expect, test } from "@playwright/test";
import { abrir } from "./historias.ts";

const TITULO = "Marco/Marco";

for (const historia of ["LaVisita", "QuienBuscaTrabajo", "ElNegocio"]) {
  test(`RF-TAL-19: con la letra al 150 %, la cabecera y el menú de abajo caben (${historia})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await abrir(page, TITULO, historia);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "24px";
    });
    const falta = await page.evaluate(() => {
      const barra = document.querySelector("[data-barra-de-abajo]");
      if (!barra) return ["no hay barra"];
      const caja = barra.getBoundingClientRect();
      const nombres = [...barra.querySelectorAll("span")].filter((s) => s.textContent);
      const cortados = nombres
        .filter((s) => {
          const c = s.getBoundingClientRect();
          return (
            s.scrollWidth > s.clientWidth + 1 ||
            // Una línea que no se ve; uno o dos píxeles de redondeo no lo son.
            s.scrollHeight - s.clientHeight >
              Number.parseFloat(getComputedStyle(s).lineHeight) / 2 ||
            c.top < caja.top ||
            c.bottom > caja.bottom + 1
          );
        })
        .map((s) => `se corta: ${s.textContent}`);
      // En la cabecera, nada se monta sobre lo de al lado.
      const cajas = [...document.querySelectorAll("header a, header button")].map((e) => ({
        texto: e.textContent,
        c: e.getBoundingClientRect(),
        dentro: e.scrollWidth <= e.clientWidth + 1,
      }));
      for (const [i, a] of cajas.entries()) {
        if (!a.dentro) cortados.push(`no le cabe su contenido: ${a.texto}`);
        for (const b of cajas.slice(i + 1))
          if (
            a.c.left < b.c.right &&
            b.c.left < a.c.right &&
            a.c.top < b.c.bottom &&
            b.c.top < a.c.bottom
          )
            cortados.push(`se montan: ${a.texto} y ${b.texto}`);
      }
      const ancho = document.documentElement.scrollWidth;
      return ancho > innerWidth ? [...cortados, `la página mide ${ancho}`] : cortados;
    });
    expect(falta).toEqual([]);
  });
}

test("RF-TAL-19: con la letra normal, la cabecera del teléfono sigue en una fila, también a 320 px", async ({
  page,
}) => {
  // 300: un margen para letras que miden algo más en otros equipos.
  for (const width of [300, 320, 360]) {
    await page.setViewportSize({ width, height: 700 });
    for (const historia of ["LaVisita", "QuienBuscaTrabajo", "ElNegocio"]) {
      await abrir(page, TITULO, historia);
      const altos = await page.evaluate(() =>
        [...(document.querySelector("header a")?.parentElement?.children ?? [])]
          .map((e) => e.getBoundingClientRect())
          .filter((c) => c.width > 0)
          .map((c) => c.top + c.height / 2),
      );
      expect(Math.max(...altos) - Math.min(...altos), `${historia} a ${width}`).toBeLessThan(2);
    }
  }
});
