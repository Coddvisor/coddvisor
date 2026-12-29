// La carga y la ruta de «Corregir mi RUC» (RF-TAL-02, R29). Solo para la dueña
// principal mientras el negocio no envió ningún aviso; a quien no le toca se le
// lleva a Mi negocio, donde está su RUC (R46). Lo que se llena está en registro-de-negocio.tsx, que baja
// aparte (abrir-negocio.tsx dice por qué).
import type { CorreccionDelIdentificador } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { pedir } from "../cliente.ts";
import { cuentaOEntrar, negocioActivo } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

/** Lo que se llena, que baja junto con los datos: al abrir ya está. */
const Corregir = lazyRouteComponent(
  siYaNoEsta(() => import("./registro-de-negocio.tsx")),
  "Corregir",
);

export const corregirRuc = createRoute({
  getParentRoute: () => raiz,
  path: "/corregir-ruc",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  loader: async () => {
    const pantalla = Corregir.preload?.();
    const negocio = await negocioActivo(await cuentaOEntrar());
    const r = negocio
      ? await pedir<CorreccionDelIdentificador>("/api/negocio/identificador")
      : null;
    if (r && !r.ok) throw new Error(r.clave);
    const ruc = negocio?.empresa.identificadorTributario;
    if (!negocio) throw redirect({ to: "/cuenta" });
    // Sin el número no hay qué corregir: no administra el negocio.
    if (!r?.datos.sePuedeCorregir || !ruc) throw redirect({ to: "/negocio" });
    await pantalla;
    return ruc;
  },
  component: function CorregirRuc() {
    return <Corregir actual={corregirRuc.useLoaderData()} />;
  },
});
