// Buscar un distrito escribiendo unas letras y elegirlo de la lista oficial (RF-TAL-32). La lista baja al
// entrar al campo. Lo que se escribe a mano también vale donde la pantalla lo deje: sugiere, no obliga.
import { texto } from "@coddvisor/textos/perfil";
import { CampoConSugerencias } from "@coddvisor/ui-web";
import { type ReactNode, type Ref, useState } from "react";
import {
  type BuscadorDeDistritos,
  buscadorDeDistritos,
  type DistritoParaElegir,
} from "../lista-de-distritos.ts";
import { claveSegunCantidad } from "../plural.ts";

export function CampoDeDistrito({
  etiqueta,
  ayuda,
  siNoBaja,
  error,
  pais,
  valor,
  elegido,
  sinEstos = [],
  maxLength,
  campo,
  alEscribir,
  alElegir,
}: {
  readonly etiqueta: string;
  readonly ayuda?: ReactNode;
  /** Qué hacer si la lista no llega. */
  readonly siNoBaja: string;
  readonly error?: ReactNode;
  readonly pais: string;
  readonly valor: string;
  /** Si lo que se ve ya salió de la lista: no se sugiere otra vez. */
  readonly elegido: boolean;
  /** Los códigos que ya no hace falta ofrecer. */
  readonly sinEstos?: readonly string[];
  readonly maxLength?: number;
  /** Para llevar el foco a él. */
  readonly campo?: Ref<HTMLInputElement>;
  readonly alEscribir: (texto: string) => void;
  readonly alElegir: (distrito: DistritoParaElegir) => void;
}) {
  // undefined: todavía no se pidió, o viene en camino.
  const [buscar, setBuscar] = useState<BuscadorDeDistritos | null | undefined>(undefined);
  const hallados =
    buscar && !elegido && valor.trim() !== ""
      ? buscar(valor).filter((d) => !sinEstos.includes(d.codigo))
      : [];
  const resultado =
    !buscar || elegido || valor.trim() === ""
      ? undefined
      : hallados.length === 0
        ? texto("talento.perfil.distrito_no_hallado")
        : texto(
            claveSegunCantidad(hallados.length, {
              una: "talento.perfil.distritos_hallados.una",
              varias: "talento.perfil.distritos_hallados.varias",
            }),
            { n: String(hallados.length) },
          );
  return (
    <CampoConSugerencias
      ref={campo}
      // Sin esto, Enter guardaría el perfil con el distrito a medias.
      enterEligeLaPrimera
      etiqueta={etiqueta}
      ayuda={buscar === null ? siNoBaja : ayuda}
      error={error}
      value={valor}
      maxLength={maxLength}
      sugerencias={hallados.map((d) => ({
        valor: d.codigo,
        texto: d.nombre,
        ...(d.provincia ? { detalle: d.provincia } : {}),
      }))}
      resultado={resultado}
      onFocus={() => {
        // Si no llegó la vez anterior, se vuelve a pedir.
        if (!buscar) void buscadorDeDistritos(pais).then((b) => setBuscar(() => b));
      }}
      onChange={(e) => alEscribir(e.currentTarget.value)}
      alElegir={(codigo) => {
        const d = hallados.find((x) => x.codigo === codigo);
        if (d) alElegir(d);
      }}
    />
  );
}
