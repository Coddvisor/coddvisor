// La página de la prueba en el navegador. La versión del formulario llega en la
// dirección (?variante=rhf&validar=al-enviar), y cada una baja en su propio
// archivo, para poder pesarlas por separado. La medición queda a mano de quien
// maneja el navegador en window.medicion.
import { type ComponentType, StrictMode, useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Controles, CuandoValidar, PropsDeFormulario } from "../comun/controles.ts";
import { TEXTOS_DEL_FORMULARIO } from "../comun/definicion.ts";
import { leerMedicion, ponerCarga, reiniciarMedicion } from "../comun/medicion.ts";
import { texto } from "../comun/textos.ts";
import { controles } from "./controles.tsx";

type Crear = (c: Controles) => ComponentType<PropsDeFormulario>;

const VARIANTES: Readonly<Record<string, () => Promise<Crear>>> = {
  "a-mano": () => import("../comun/a-mano.tsx").then((m) => m.crearFormularioAMano),
  rhf: () => import("../comun/con-rhf.tsx").then((m) => m.crearFormularioConRHF),
  // Solo en la web: los campos de texto enlazados con «register», sin controlar.
  "rhf-registro": () =>
    import("./con-rhf-registro.tsx").then((m) => () => m.FormularioConRHFRegistrado),
  tanstack: () => import("../comun/con-tanstack.tsx").then((m) => m.crearFormularioConTanStack),
  "tanstack-por-campo": () =>
    import("../comun/con-tanstack.tsx").then(
      (m) => (c: Controles) => m.crearFormularioConTanStack(c, "por-campo"),
    ),
};

declare global {
  interface Window {
    medicion: {
      leer: typeof leerMedicion;
      reiniciar: typeof reiniciarMedicion;
      ponerCarga: typeof ponerCarga;
    };
  }
}
window.medicion = { leer: leerMedicion, reiniciar: reiniciarMedicion, ponerCarga };

function Pagina({
  Formulario,
  validar,
}: {
  Formulario: ComponentType<PropsDeFormulario>;
  validar: CuandoValidar;
}) {
  const [enviado, setEnviado] = useState<string | null>(null);
  const alEnviar = useCallback((valores: unknown) => setEnviado(JSON.stringify(valores)), []);
  // El formulario no se vuelve a dibujar cuando cambia lo de esta página.
  const formulario = useMemo(
    () => <Formulario validar={validar} alEnviar={alEnviar} />,
    [Formulario, validar, alEnviar],
  );
  return (
    <main>
      <h1>{texto(TEXTOS_DEL_FORMULARIO.titulo)}</h1>
      {formulario}
      {enviado === null ? null : <pre data-testid="enviado">{enviado}</pre>}
    </main>
  );
}

const pedido = new URLSearchParams(window.location.search);
const variante = pedido.get("variante") ?? "";
const validar: CuandoValidar = pedido.get("validar") === "al-cambiar" ? "al-cambiar" : "al-enviar";
const cargar = VARIANTES[variante];
const raiz = document.getElementById("raiz");
if (cargar === undefined || raiz === null) {
  // Sin versión no hay nada que medir: la página dice cuáles hay, para quien la abre a mano.
  document.body.textContent = Object.keys(VARIANTES)
    .map((v) => `?variante=${v}`)
    .join("  ");
} else {
  const crear = await cargar();
  const Formulario = crear(controles);
  // Con ?estricto=1 corre el modo estricto de React, que solo actúa al desarrollar.
  const pagina = <Pagina Formulario={Formulario} validar={validar} />;
  createRoot(raiz).render(
    pedido.get("estricto") === "1" ? <StrictMode>{pagina}</StrictMode> : pagina,
  );
}
