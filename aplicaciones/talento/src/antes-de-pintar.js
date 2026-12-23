// RF-TAL-43: pone lo elegido antes de pintar. Es lo mismo que hace apariencia.ts.
(() => {
  try {
    const elegida = localStorage.getItem("coddvisor.talento.apariencia");
    if (elegida !== "oscuro" && elegida !== "dispositivo") return;
    const raiz = document.documentElement;
    if (elegida === "oscuro") raiz.setAttribute("data-tema", elegida);
    else raiz.removeAttribute("data-tema");
    document.querySelector('meta[name="color-scheme"]').content =
      elegida === "oscuro" ? "dark" : "light dark";
  } catch {}
})();
