// Prueba de compatibilidad: las mismas librerías de React (formularios, lista
// virtualizada, textos traducidos) armadas con React 19 y con preact/compat.
import * as React from "react";
import { useState, useRef } from "react";
import * as ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import { useForm } from "react-hook-form";
import { useVirtualizer } from "@tanstack/react-virtual";
import i18next from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

i18next.use(initReactI18next).init({
  lng: "es",
  resources: {
    es: { translation: { buscar: "Buscar prenda", fila: "Prenda {{n}}", requerido: "Escriba un precio" } },
    en: { translation: { buscar: "Search item", fila: "Item {{n}}", requerido: "Enter a price" } },
  },
  interpolation: { escapeValue: false },
});

function Formulario() {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors } } = useForm();
  return (
    <form id="form" onSubmit={handleSubmit((d) => { window.__enviado = d; })}>
      <input id="precio" {...register("precio", { required: t("requerido"), pattern: { value: /^\d+(\.\d{1,2})?$/, message: "mal" } })} />
      <button id="guardar" type="submit">OK</button>
      {errors.precio && <span id="error">{errors.precio.message}</span>}
    </form>
  );
}

function Lista() {
  const { t } = useTranslation();
  const padre = useRef(null);
  const v = useVirtualizer({ count: 5000, getScrollElement: () => padre.current, estimateSize: () => 40, overscan: 5 });
  return (
    <div id="lista" ref={padre} style={{ height: 400, overflow: "auto" }}>
      <div style={{ height: v.getTotalSize(), position: "relative" }}>
        {v.getVirtualItems().map((it) => (
          <div key={it.key} className="vfila" style={{ position: "absolute", top: 0, height: 40, transform: `translateY(${it.start}px)` }}>{t("fila", { n: it.index })}</div>
        ))}
      </div>
    </div>
  );
}

function Transicion() {
  const [pendiente, empezar] = React.useTransition ? React.useTransition() : [false, (f) => f()];
  const [n, setN] = useState(0);
  window.__vioPendiente ??= false;
  if (pendiente) window.__vioPendiente = true;
  return <button id="transicion" onClick={() => empezar(() => { const t0 = performance.now(); while (performance.now() - t0 < 50); setN(n + 1); })}>{n}</button>;
}

function App() {
  const { t, i18n } = useTranslation();
  return (
    <div>
      <h1 id="titulo">{t("buscar")}</h1>
      <button id="idioma" onClick={() => i18n.changeLanguage("en")}>en</button>
      <Formulario />
      <Lista />
      <Transicion />
    </div>
  );
}

window.__apis = {
  use: typeof React.use,
  useActionState: typeof React.useActionState,
  useOptimistic: typeof React.useOptimistic,
  useFormStatus: typeof ReactDOM.useFormStatus,
  useTransition: typeof React.useTransition,
  useDeferredValue: typeof React.useDeferredValue,
  useSyncExternalStore: typeof React.useSyncExternalStore,
  useId: typeof React.useId,
  Activity: typeof React.Activity,
  useEffectEvent: typeof React.useEffectEvent,
};
createRoot(document.getElementById("app")).render(<App />);
