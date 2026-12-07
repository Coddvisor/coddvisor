// Los campos: la etiqueta siempre a la vista y asociada, la ayuda y el error
// leídos con el campo, y lo inválido marcado (EX-18).
import { campo } from "@coddvisor/ui-recetas";
import { type ComponentProps, type ReactNode, useId } from "react";
import { IconoAlerta } from "./Iconos.tsx";

interface Comunes {
  readonly etiqueta: ReactNode;
  readonly ayuda?: ReactNode;
  readonly error?: ReactNode;
}

function useDescripcion(ayuda: ReactNode, error: ReactNode) {
  const id = useId();
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describe = [idAyuda, idError].filter(Boolean).join(" ") || undefined;
  return { id, idAyuda, idError, describe };
}

function Pie({ idAyuda, ayuda, idError, error }: Record<string, ReactNode> & Comunes) {
  const s = campo();
  return (
    <>
      {ayuda ? (
        <p id={String(idAyuda)} className={s.ayuda()}>
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={String(idError)} className={s.error()}>
          <IconoAlerta clase="size-icon-md shrink-0" />
          {error}
        </p>
      ) : null}
    </>
  );
}

export function CampoDeTexto({
  etiqueta,
  ayuda,
  error,
  ...resto
}: Comunes & Omit<ComponentProps<"input">, "className" | "style" | "id">) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      <input
        type="text"
        {...resto}
        id={d.id}
        aria-describedby={d.describe}
        aria-invalid={error ? true : undefined}
        className={s.control()}
      />
      <Pie
        etiqueta={etiqueta}
        ayuda={ayuda}
        error={error}
        idAyuda={d.idAyuda}
        idError={d.idError}
      />
    </div>
  );
}

export interface Opcion {
  readonly valor: string;
  readonly texto: string;
}

/** Elegir de una lista larga (la zona horaria). Para pocas opciones a la vista van píldoras. */
export function Selector({
  etiqueta,
  ayuda,
  error,
  opciones,
  ...resto
}: Comunes & { readonly opciones: readonly Opcion[] } & Omit<
    ComponentProps<"select">,
    "className" | "style" | "id" | "children"
  >) {
  const s = campo();
  const d = useDescripcion(ayuda, error);
  return (
    <div className={s.raiz()}>
      <label htmlFor={d.id} className={s.etiqueta()}>
        {etiqueta}
      </label>
      <select
        {...resto}
        id={d.id}
        aria-describedby={d.describe}
        aria-invalid={error ? true : undefined}
        className={s.control()}
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      <Pie
        etiqueta={etiqueta}
        ayuda={ayuda}
        error={error}
        idAyuda={d.idAyuda}
        idError={d.idError}
      />
    </div>
  );
}
