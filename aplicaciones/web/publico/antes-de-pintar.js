// EX-18: quien eligió el modo día en este equipo no ve la noche mientras carga la web. El marco de la
// entrada (paquetes/ui-web, MarcoDeEntrada) lo guarda con esta clave y lo pone otra vez al pintar. Va en su
// archivo porque la página no deja correr programas escritos en el HTML. Lo comprueba entrar.e2e.ts.
try {
  if (localStorage.getItem("coddvisor.entrada.modo") === "claro")
    document.documentElement.dataset.tema = "claro";
} catch {}
