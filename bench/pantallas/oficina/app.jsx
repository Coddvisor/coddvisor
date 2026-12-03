// Una pantalla de la oficina con el stack propuesto: React Hook Form, TanStack
// Query, Zustand, componentes de Radix (los que usa shadcn/ui), cva, clsx,
// tailwind-merge y lucide. Se arma con React 19 y con Preact 11 por preact/compat.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useForm } from "react-hook-form";
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import * as Dialog from "@radix-ui/react-dialog";
import * as Select from "@radix-ui/react-select";
import { cva } from "class-variance-authority";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Check, ChevronDown, Plus } from "lucide-react";

const cn = (...a) => twMerge(clsx(a));
const boton = cva("inline-flex items-center gap-2 rounded-md px-4 min-h-12 font-semibold", {
  variants: { tipo: { principal: "bg-boton text-boton-texto", secundario: "bg-boton-2 text-boton-2-texto" } },
  defaultVariants: { tipo: "principal" },
});

// Un «servidor» en memoria: la pantalla pide sus datos como si fueran de /api.
const productos = [{ id: 1, nombre: "Polo básico", categoria: "polos" }];
const api = {
  listar: () => new Promise((ok) => setTimeout(() => ok([...productos]), 30)),
  crear: (p) => new Promise((ok) => setTimeout(() => { productos.push({ id: productos.length + 1, ...p }); ok(p); }, 30)),
};

const useLocal = create((set) => ({ local: "Tienda centro", cambiar: (local) => set({ local }) }));

function Productos() {
  const { data, isLoading } = useQuery({ queryKey: ["productos"], queryFn: api.listar });
  const local = useLocal((s) => s.local);
  if (isLoading) return <p id="cargando">Cargando</p>;
  return (
    <section>
      <h2 id="local">{local}</h2>
      <ul id="productos">{data.map((p) => <li key={p.id}>{p.nombre} ({p.categoria})</li>)}</ul>
    </section>
  );
}

function Nuevo() {
  const [abierto, setAbierto] = useState(false);
  const [categoria, setCategoria] = useState("polos");
  const qc = useQueryClient();
  const crear = useMutation({ mutationFn: api.crear, onSuccess: () => { qc.invalidateQueries({ queryKey: ["productos"] }); setAbierto(false); } });
  const { register, handleSubmit, formState: { errors } } = useForm();
  return (
    <Dialog.Root open={abierto} onOpenChange={setAbierto}>
      <Dialog.Trigger asChild><button id="abrir" className={boton()}><Plus size={20} />Agregar producto</button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40" />
        <Dialog.Content id="dialogo" className={cn("fixed left-1/2 top-1/2 w-96 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-tarjeta p-6", "shadow-lg")}>
          <Dialog.Title>Nuevo producto</Dialog.Title>
          <form onSubmit={handleSubmit((d) => crear.mutate({ ...d, categoria }))}>
            <input id="nombre" className="border border-borde rounded-md p-3 w-full" {...register("nombre", { required: "Escriba el nombre" })} />
            {errors.nombre && <p id="error">{errors.nombre.message}</p>}
            <Select.Root value={categoria} onValueChange={setCategoria}>
              <Select.Trigger id="categoria" className={boton({ tipo: "secundario" })}><Select.Value /><ChevronDown size={16} /></Select.Trigger>
              <Select.Portal>
                <Select.Content position="popper" className="bg-tarjeta border border-borde rounded-md">
                  <Select.Viewport>
                    {["polos", "jeans", "calzado"].map((c) => (
                      <Select.Item key={c} value={c} id={`op-${c}`} className="p-3 flex gap-2"><Select.ItemText>{c}</Select.ItemText><Select.ItemIndicator><Check size={16} /></Select.ItemIndicator></Select.Item>
                    ))}
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
            <button id="guardar" type="submit" className={boton()}>Guardar</button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const qc = new QueryClient();
createRoot(document.getElementById("app")).render(
  <QueryClientProvider client={qc}><Nuevo /><Productos /></QueryClientProvider>,
);
