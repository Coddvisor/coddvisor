// El marco con la letra grande del teléfono (RF-TAL-19, EX-18; WCAG 1.4.4 y 1.4.10): a 360 px y con
// la letra al 150 %, nada se sale de lado y los nombres del menú se leen enteros. En la barra de abajo se leen
// siempre los tres nombres de la visita. Los de quien busca trabajo («Mis postulaciones») y los cuatro del negocio (R41)
// no caben con la letra tan grande: esas barras dicen el de la página donde está la persona y las otras pestañas quedan con su
// ícono (R36). Ninguna se sale de la pantalla ni pierde su nombre para quien la oye.
import { expect, test } from "@playwright/test";
import { abrir } from "./historias.ts";

const TITULO = "Marco/Marco";

for (const historia of ["LaVisita", "QuienBuscaTrabajo", "ElNegocio", "ConCampana"]) {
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
  // 300: un margen para letras que miden algo más en otros equipos. Con la campana y «Publicar» a la vez, el margen
  // es menor: por debajo de 320 pasan a otra línea, sin salirse.
  for (const width of [300, 320, 360]) {
    await page.setViewportSize({ width, height: 700 });
    for (const historia of ["LaVisita", "QuienBuscaTrabajo", "ElNegocio", "ConCampana"]) {
      if (historia === "ConCampana" && width < 320) continue;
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

/** Lo que se sale o se corta en la barra de abajo, con cada pestaña marcada por turno, y el nombre que falta. */
const loQueNoCabeEnLaBarra = (seLeenTodas: boolean) => {
  const faltas: string[] = [];
  const barra = document.querySelector("[data-barra-de-abajo]");
  const pestanas = [...(barra?.querySelectorAll(":scope > a, button[aria-expanded]") ?? [])];
  const marcar = (cual: Element | null) => {
    for (const p of pestanas)
      if (p === cual) p.setAttribute("aria-current", "page");
      else p.removeAttribute("aria-current");
  };
  const nombreDe = (p: Element) => p.querySelector(":scope > span");
  const aLaVista = (e: Element) => e.getBoundingClientRect().width > 1;
  if (pestanas.length < 3) return [`la barra tiene ${pestanas.length} pestañas`];
  for (const marcada of pestanas) {
    marcar(marcada);
    const donde = `con «${nombreDe(marcada)?.textContent}» marcada`;
    for (const p of pestanas) {
      const nombre = nombreDe(p);
      const dice = `«${nombre?.textContent}»`;
      const c = p.getBoundingClientRect();
      if (c.left < 0 || c.right > innerWidth)
        faltas.push(`${donde}, ${dice} va de ${Math.round(c.left)} a ${Math.round(c.right)}`);
      if (p.scrollWidth > p.clientWidth + 1) faltas.push(`${donde}, a ${dice} no le cabe lo suyo`);
      if (!p.querySelector("svg")) faltas.push(`${donde}, ${dice} no tiene ícono`);
      if (!nombre) faltas.push(`${donde}, una pestaña no tiene nombre`);
      else if (aLaVista(nombre)) {
        if (nombre.scrollHeight > nombre.clientHeight + 2)
          faltas.push(`${donde}, ${dice} se corta`);
      } else if (seLeenTodas || p === marcada) faltas.push(`${donde}, no se lee ${dice}`);
    }
  }
  return faltas;
};

for (const [historia, seLeenTodas] of [
  ["LaVisita", true],
  ["QuienBuscaTrabajo", false],
  // Con Postulantes son cuatro (R41): ya no caben todas.
  ["ElNegocio", false],
] as const) {
  test(`RF-TAL-19, EX-18: con la letra del navegador al 150 % y al doble, ninguna pestaña de la barra se sale${seLeenTodas ? " y se leen todas" : ""} (${historia})`, async ({
    page,
  }) => {
    const cdp = await page.context().newCDPSession(page);
    const faltas: string[] = [];
    for (const letra of [24, 28, 32]) {
      // El ajuste del navegador, como quien agranda la letra: cambia también los cortes de la pantalla.
      await cdp.send("Page.setFontSizes", { fontSizes: { standard: letra, fixed: letra } });
      for (const width of [320, 360, 375, 430]) {
        await page.setViewportSize({ width, height: 780 });
        await abrir(page, TITULO, historia);
        for (const f of await page.evaluate(loQueNoCabeEnLaBarra, seLeenTodas))
          faltas.push(`letra ${letra}, a ${width}, ${f}`);
      }
    }
    expect(faltas).toEqual([]);
  });
}

test("RF-TAL-19, EX-26: con la letra normal, la barra dice el nombre de todas sus pestañas, también a 320 px", async ({
  page,
}) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 700 });
    for (const [historia, cuantas] of [
      ["LaVisita", 3],
      ["QuienBuscaTrabajo", 3],
      ["ElNegocio", 4],
    ] as const) {
      await abrir(page, TITULO, historia);
      const nombres = page.locator(
        "[data-barra-de-abajo] > a > span, [data-barra-de-abajo] button[aria-expanded] > span",
      );
      const escondidos = await nombres.evaluateAll((todos) =>
        todos.filter((s) => s.getBoundingClientRect().width <= 1).map((s) => s.textContent),
      );
      await expect(nombres, `${historia} a ${width}`).toHaveCount(cuantas);
      expect(escondidos, `${historia} a ${width}`).toEqual([]);
    }
  }
});
